#!/usr/bin/env python3
"""Local data for city pages. `python3 tools/localdata.py` -> src/localdata.json

For every city in CITIES it asks two US government services (both public domain, no key):
  - api.weather.gov      forecast grid for the live slab forecast, and the county the point sits in
  - ncei.noaa.gov        1991-2020 monthly climate normals from the nearest reporting station
Nothing here is typed in by hand except the city name and a rough lat/lon; the county, the station
and every number on a city page come back from those services. Results are cached in the JSON, so
re-running only fetches cities that are missing. Delete a city's entry to refresh it.
"""
import json, math, os, subprocess, sys, time, urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'localdata.json')
UA = 'User-Agent: (southerngarage.com site build)'

# state slug, city, lat, lon, nearby towns
CITIES = [
 ('alabama','Clanton',32.8387,-86.6294,['Jemison','Thorsby','Maplesville','Verbena','Calera','Montevallo']),
 ('alabama','Birmingham',33.5186,-86.8104,['Hoover','Vestavia Hills','Trussville','Bessemer','Pelham','Alabaster','Gardendale','Leeds']),
 ('alabama','Huntsville',34.7304,-86.5861,['Madison','Athens','Decatur','Harvest','Meridianville','Hazel Green','Owens Cross Roads','New Market']),
 ('alabama','Montgomery',32.3792,-86.3077,['Prattville','Millbrook','Wetumpka','Pike Road','Deatsville','Tallassee']),
 ('alabama','Mobile',30.6954,-88.0399,['Daphne','Fairhope','Saraland','Theodore','Semmes','Spanish Fort','Foley']),
 ('alabama','Tuscaloosa',33.2098,-87.5692,['Northport','Cottondale','Brookwood','Moundville','Coker','Vance']),
 ('georgia','Atlanta',33.7490,-84.3880,['Marietta','Roswell','Alpharetta','Lawrenceville','Douglasville','McDonough','Newnan','Canton']),
 ('georgia','Athens',33.9519,-83.3576,['Watkinsville','Winterville','Bogart','Jefferson','Commerce','Monroe','Danielsville']),
 ('georgia','Augusta',33.4735,-82.0105,['Evans','Martinez','Grovetown','Hephzibah','Thomson','Waynesboro']),
 ('georgia','Columbus',32.4610,-84.9877,['Phenix City','Fort Moore','Hamilton','Cataula','Smiths Station','Pine Mountain']),
 ('georgia','Macon',32.8407,-83.6324,['Warner Robins','Perry','Gray','Forsyth','Byron','Fort Valley']),
 ('georgia','Savannah',32.0809,-81.0912,['Pooler','Richmond Hill','Rincon','Garden City','Port Wentworth','Hinesville']),
 ('florida','Jacksonville',30.3322,-81.6557,['Orange Park','Middleburg','Fernandina Beach','St. Augustine','Callahan','Green Cove Springs']),
 ('florida','Pensacola',30.4213,-87.2169,['Milton','Pace','Gulf Breeze','Cantonment','Navarre','Crestview']),
 ('florida','Tallahassee',30.4383,-84.2807,['Crawfordville','Quincy','Havana','Monticello','Woodville']),
 ('florida','Orlando',28.5384,-81.3789,['Kissimmee','Sanford','Apopka','Winter Garden','Clermont','St. Cloud','Oviedo']),
 ('florida','Tampa',27.9506,-82.4572,['Brandon','Plant City','Riverview','Wesley Chapel','Lutz','Zephyrhills','Lakeland']),
 ('louisiana','Shreveport',32.5252,-93.7502,['Bossier City','Haughton','Benton','Minden','Greenwood','Stonewall']),
 ('louisiana','Monroe',32.5093,-92.1193,['West Monroe','Ruston','Bastrop','Sterlington','Calhoun','Rayville']),
 ('louisiana','Lafayette',30.2241,-92.0198,['Youngsville','Broussard','Carencro','Scott','New Iberia','Breaux Bridge']),
 ('louisiana','Baton Rouge',30.4515,-91.1871,['Denham Springs','Zachary','Central','Gonzales','Prairieville','Walker']),
 ('louisiana','Lake Charles',30.2266,-93.2174,['Sulphur','Moss Bluff','Westlake','Iowa','DeQuincy','Jennings']),
 ('north-carolina','Charlotte',35.2271,-80.8431,['Concord','Gastonia','Huntersville','Matthews','Mooresville','Monroe','Kannapolis']),
 ('north-carolina','Raleigh',35.7796,-78.6382,['Cary','Apex','Wake Forest','Garner','Clayton','Fuquay-Varina','Durham']),
 ('north-carolina','Greensboro',36.0726,-79.7920,['High Point','Winston-Salem','Burlington','Kernersville','Reidsville','Asheboro']),
 ('north-carolina','Fayetteville',35.0527,-78.8784,['Hope Mills','Spring Lake','Raeford','Lumberton','Dunn','Sanford']),
 ('north-carolina','Asheville',35.5951,-82.5515,['Hendersonville','Weaverville','Black Mountain','Waynesville','Fletcher','Candler']),
 ('south-carolina','Greenville',34.8526,-82.3940,['Greer','Simpsonville','Easley','Taylors','Mauldin','Travelers Rest']),
 ('south-carolina','Columbia',34.0007,-81.0348,['Lexington','Irmo','West Columbia','Blythewood','Chapin','Camden']),
 ('south-carolina','Charleston',32.7765,-79.9311,['Summerville','Mount Pleasant','Goose Creek','Moncks Corner','Ladson','Johns Island']),
 ('south-carolina','Myrtle Beach',33.6891,-78.8867,['Conway','Socastee','Murrells Inlet','Longs','Loris','Little River']),
 ('south-carolina','Spartanburg',34.9496,-81.9320,['Boiling Springs','Duncan','Inman','Gaffney','Woodruff','Lyman']),
 ('virginia','Richmond',37.5407,-77.4360,['Mechanicsville','Midlothian','Chesterfield','Glen Allen','Ashland','Petersburg','Powhatan']),
 ('virginia','Virginia Beach',36.8529,-75.9780,['Chesapeake','Norfolk','Suffolk','Portsmouth','Hampton','Newport News']),
 ('virginia','Roanoke',37.2710,-79.9414,['Salem','Vinton','Christiansburg','Blacksburg','Rocky Mount','Bedford']),
 ('virginia','Lynchburg',37.4138,-79.1422,['Forest','Madison Heights','Amherst','Appomattox','Rustburg','Altavista']),
 ('virginia','Charlottesville',38.0293,-78.4767,['Crozet','Ruckersville','Waynesboro','Staunton','Palmyra','Gordonsville']),
 ('west-virginia','Charleston',38.3498,-81.6326,['South Charleston','St. Albans','Nitro','Hurricane','Elkview','Dunbar']),
 ('west-virginia','Huntington',38.4192,-82.4452,['Barboursville','Milton','Ceredo','Kenova','Ona','Wayne']),
 ('west-virginia','Morgantown',39.6295,-79.9559,['Fairmont','Westover','Star City','Kingwood','Bruceton Mills','Cheat Lake']),
 ('west-virginia','Parkersburg',39.2667,-81.5615,['Vienna','Williamstown','Mineral Wells','Ravenswood','Elizabeth','St. Marys']),
 ('west-virginia','Beckley',37.7782,-81.1882,['Oak Hill','Fayetteville','Daniels','Shady Spring','Princeton','Summersville']),
 ('alabama','Dothan',31.2232,-85.3905,['Headland','Ozark','Enterprise','Ashford','Cowarts','Midland City','Abbeville']),
 ('georgia','Dublin',32.5404,-82.9038,['East Dublin','Dudley','Rentz','Cochran','Eastman','Wrightsville','Soperton']),
 ('georgia','Valdosta',30.8327,-83.2785,['Hahira','Lake Park','Quitman','Remerton','Lakeland','Nashville']),
 ('georgia','Carrollton',33.5801,-85.0766,['Villa Rica','Bremen','Temple','Bowdon','Whitesburg','Mount Zion']),
 ('georgia','Jackson',33.2946,-83.9660,['Locust Grove','Flovilla','Jenkinsburg','Griffin','Monticello','Barnesville']),
 ('georgia','Adel',31.1374,-83.4235,['Sparks','Lenox','Hahira','Nashville','Tifton','Moultrie']),
 ('tennessee','Murfreesboro',35.8456,-86.3903,['Smyrna','La Vergne','Christiana','Lascassas','Rockvale','Woodbury','Shelbyville']),
 ('alabama','Wetumpka',32.5404,-86.207,['Millbrook', 'Deatsville', 'Montgomery', 'Prattville', 'Tallassee', 'Pike Road']),
 ('alabama','Robertsdale',30.5571,-87.7047,['Silverhill', 'Summerdale', 'Loxley', 'Fairhope', 'Daphne', 'Foley', 'Elberta']),
 ('alabama','Russellville',34.5057,-87.7281,['Littleville', 'Phil Campbell', 'Tuscumbia', 'Muscle Shoals', 'Bear Creek', 'Hackleburg', 'Sheffield']),
 ('alabama','Valley',32.8014,-85.2044,['Lanett', 'West Point', 'La Fayette', 'Opelika', 'LaGrange', 'Hamilton', 'Smiths Station']),
 ('alabama','Andalusia',31.3094,-86.478,['Opp', 'Florala', 'Brantley', 'Elba', 'Georgiana', 'Samson']),
 ('alabama','Tuskegee',32.4187,-85.6825,['Notasulga', 'Tallassee', 'Auburn', 'Union Springs', 'Opelika', 'Eclectic', 'Camp Hill']),
 ('alabama','Bay Minette',30.8944,-87.7913,['Spanish Fort', 'Creola', 'Loxley', 'Satsuma', 'Daphne', 'Saraland', 'Chickasaw']),
 ('alabama','Atmore',31.1241,-87.4578,['Flomaton', 'Century', 'Frisco City', 'Brewton', 'East Brewton', 'Bay Minette', 'Monroeville']),
 ('alabama','Oneonta',33.947,-86.4898,['Blountsville', 'Springville', 'Ashville', 'Odenville', 'Hanceville', 'Argo', 'Clay']),
 ('alabama','Greenville',31.8431,-86.637,['Fort Deposit', 'Georgiana', 'Luverne', 'Hayneville', 'Mosses', 'Brantley']),
 ('alabama','Demopolis',32.4997,-87.8267,['Linden', 'Greensboro', 'Uniontown', 'Livingston', 'Eutaw', 'York']),
 ('alabama','Opp',31.2844,-86.2574,['Andalusia', 'Elba', 'Samson', 'Florala', 'New Brockton']),
 ('alabama','Semmes',30.7962,-88.2476,['Prichard', 'Saraland', 'Chickasaw', 'Satsuma', 'Mobile', 'Creola', 'Citronelle']),
 ('kentucky','Glasgow',37.0048,-85.9259,['Cave City', 'Horse Cave', 'Smiths Grove', 'Edmonton', 'Munfordville', 'Brownsville', 'Scottsville']),
 ('kentucky','Bardstown',37.8177,-85.4553,['Lebanon Junction', 'Springfield', 'Mount Washington', 'Shepherdsville', 'Lebanon', 'Pioneer Village', 'Hillview']),
 ('kentucky','Lawrenceburg',38.0339,-84.9047,['Versailles', 'Frankfort', 'Midway', 'Wilmore', 'Harrodsburg', 'Nicholasville', 'Shelbyville']),
 ('kentucky','Campbellsville',37.3439,-85.3522,['Greensburg', 'Lebanon', 'Columbia', 'Loretto', 'Liberty', 'Russell Springs', 'Springfield']),
 ('kentucky','Alexandria',38.9678,-84.3846,['Cold Spring', 'New Richmond', 'Highland Heights', 'Taylor Mill', 'Wilder', 'Southgate', 'Covington']),
 ('kentucky','La Grange',38.3973,-85.3768,['Crestwood', 'Pewee Valley', 'Orchard Grass Hills', 'Worthington Hills', 'Eminence', 'Anchorage', 'Simpsonville']),
 ('kentucky','Franklin',36.718,-86.5576,['Portland', 'Auburn', 'Cross Plains', 'White House', 'Bowling Green', 'Scottsville', 'Westmoreland']),
 ('kentucky','Paris',38.2002,-84.2727,['Cynthiana', 'Winchester', 'Georgetown', 'Lexington-Fayette urban county', 'Carlisle', 'Mount Sterling']),
 ('kentucky','Mayfield',36.7375,-88.6445,['Benton', 'Murray', 'Clinton', 'Fulton', 'South Fulton', 'Bardwell', 'Paducah']),
 ('kentucky','Middlesborough',36.6135,-83.7225,['Harrogate', 'Pineville', 'Tazewell', 'New Tazewell', 'Barbourville']),
 ('kentucky','Maysville',38.65,-83.793,['Aberdeen', 'Ripley', 'Manchester', 'Flemingsburg', 'Georgetown', 'West Union']),
 ('kentucky','Oak Grove',36.6738,-87.4225,['Pembroke', 'Clarksville', 'Hopkinsville', 'Guthrie', 'Elkton', 'Cadiz', 'Dover']),
 ('kentucky','Mount Sterling',38.0655,-83.9488,['Jeffersonville', 'Owingsville', 'Winchester', 'Stanton', 'Carlisle', 'Paris']),
 ('kentucky','London',37.11,-84.0817,['Corbin', 'Manchester', 'Barbourville', 'Mount Vernon', 'McKee', 'Williamsburg', 'Brodhead']),
 ('kentucky','Russellville',36.8395,-86.8956,['Auburn', 'Lewisburg', 'Adairville', 'Elkton', 'Guthrie', 'Orlinda', 'Franklin']),
 ('kentucky','Pikeville',37.4769,-82.5288,['Coal Run Village', 'Wheelwright', 'Elkhorn City', 'Prestonsburg', 'Williamson', 'Jenkins', 'Clintwood']),
 ('tennessee','Paris',36.2927,-88.3081,['McKenzie', 'Bruceton', 'Camden', 'Huntingdon', 'Dresden']),
 ('tennessee','Pulaski',35.1933,-87.0336,['Cornersville', 'Ardmore', 'Lawrenceburg', 'Ardmore', 'Lewisburg', 'Loretto', 'Lexington']),
 ('tennessee','Lenoir City',35.8158,-84.283,['Loudon', 'Farragut', 'Oak Ridge', 'Louisville', 'Kingston', 'Vonore', 'Oliver Springs']),
 ('tennessee','Collegedale',35.0535,-85.048,['Ringgold', 'East Ridge', 'Chattanooga', 'Varnell', 'Lakesite', 'Cleveland', 'Fort Oglethorpe']),
 ('tennessee','Martin',36.3379,-88.8514,['Dresden', 'South Fulton', 'Greenfield', 'Fulton', 'Union City', 'Dyer']),
 ('tennessee','Union City',36.4271,-89.0477,['South Fulton', 'Fulton', 'Hickman', 'Martin', 'Dresden']),
 ('tennessee','Atoka',35.4259,-89.7844,['Munford', 'Brighton', 'Millington', 'Lakeland', 'Covington', 'Bartlett', 'Arlington']),
 ('tennessee','Fairview',35.9824,-87.127,["Kingston Springs", "Pegram", "White Bluff", "Burns", "Dickson", "Franklin", "Thompson's Station"]),
 ('tennessee','Clinton',36.0973,-84.1289,['Norris', 'Rocky Top', 'Oliver Springs', 'Oak Ridge', 'Knoxville', 'Caryville', 'Farragut']),
 ('tennessee','Brownsville',35.589,-89.2579,['Bells', 'Alamo', 'Ripley', 'Whiteville', 'Halls']),
 ('tennessee','Jefferson City',36.1208,-83.4833,['Dandridge', 'White Pine', 'Morristown', 'Blaine', 'Sevierville', 'Plainview', 'Bean Station']),
 ('tennessee','Covington',35.5659,-89.6485,['Brighton', 'Atoka', 'Munford', 'Ripley', 'Osceola', 'Millington', 'Lakeland']),
 ('tennessee','Milan',35.912,-88.754,['Medina', 'Humboldt', 'Three Way', 'Trenton', 'Dyer', 'Greenfield', 'Jackson']),
 ('ohio','Warren',41.2396,-80.816,['Niles', 'Lordstown', 'McDonald', 'Girard', 'Cortland', 'Newton Falls', 'Windham']),
 ('ohio','Marion',40.5967,-83.1232,['Cardington', 'Richwood', 'Mount Gilead', 'Bucyrus', 'Upper Sandusky', 'Galion', 'Delaware']),
 ('ohio','Lima',40.7407,-84.1121,['Elida', 'Cridersville', 'Columbus Grove', 'Wapakoneta', 'Spencerville', 'Delphos', 'Ada']),
 ('ohio','Bowling Green',41.3777,-83.6496,['Waterville', 'Perrysburg', 'Whitehouse', 'Maumee', 'North Baltimore', 'Rossford', 'Woodville']),
 ('ohio','Marysville',40.228,-83.3594,['Plain City', 'North Lewisburg', 'Dublin', 'Richwood', 'Mechanicsburg', 'Powell', 'Delaware']),
 ('ohio','Troy',40.041,-84.2224,['Tipp City', 'Piqua', 'West Milton', 'Covington', 'Union', 'Vandalia', 'New Carlisle']),
 ('ohio','Wooster',40.8191,-81.9316,['Orrville', 'Creston', 'Dalton', 'Rittman', 'Seville', 'Lodi', 'Doylestown']),
 ('ohio','Pickerington',39.8875,-82.7641,['Canal Winchester', 'Reynoldsburg', 'Lithopolis', 'Groveport', 'Whitehall', 'Baltimore', 'Pataskala']),
 ('ohio','Medina',41.1346,-81.8695,['Seville', 'Brunswick', 'Lodi', 'Wadsworth', 'Creston', 'Rittman', 'Strongsville']),
 ('ohio','Zanesville',39.956,-82.0135,['South Zanesville', 'Roseville', 'Dresden', 'Crooksville', 'New Concord', 'New Lexington']),
 ('ohio','Athens',39.3263,-82.1002,['Nelsonville', 'Glouster', 'Pomeroy', 'McArthur', 'Logan']),
 ('ohio','Sandusky',41.4559,-82.7144,['Huron', 'Port Clinton', 'Bellevue', 'Norwalk', 'Clyde', 'Vermilion', 'Fremont']),
 ('ohio','Solon',41.386,-81.4408,['Bedford Heights', 'Oakwood', 'Moreland Hills', 'Chagrin Falls', 'Orange', 'Twinsburg', 'Reminderville']),
 ('ohio','Oxford',39.5056,-84.7443,['Camden', 'New Miami', 'Hamilton', 'Liberty', 'Trenton', 'Brookville', 'Fairfield']),
 ('ohio','Chillicothe',39.3405,-82.9961,['Kingston', 'Frankfort', 'Waverly', 'Bainbridge', 'Williamsport', 'Circleville', 'Piketon']),
 ('ohio','Alliance',40.9112,-81.1198,['Sebring', 'Louisville', 'Hartville', 'East Canton', 'Minerva', 'Salem', 'North Canton']),
 ('texas','Victoria',28.8285,-96.986,['Edna', 'Port Lavaca', 'Cuero', 'Goliad']),
 ('texas','Longview',32.5202,-94.7611,['White Oak', 'Kilgore', 'Gladewater', 'Hallsville', 'Gilmer', 'Overton']),
 ('texas','Texarkana',33.4492,-94.085,['Nash', 'Wake Village', 'Texarkana', 'Hooks', 'Ashdown', 'New Boston']),
 ('texas','Lufkin',31.3229,-94.729,['Hudson', 'Burke', 'Huntington', 'Diboll', 'Wells', 'Nacogdoches', 'Corrigan']),
 ('texas','Burleson',32.5165,-97.3274,['Crowley', 'Joshua', 'Everman', 'Keene', 'Edgecliff Village', 'Alvarado', 'Forest Hill']),
 ('texas','San Marcos',29.8736,-97.9367,['Kyle', 'Uhland', 'Wimberley', 'Woodcreek', 'Buda', 'Lockhart', 'New Braunfels']),
 ('texas','Rowlett',32.9159,-96.5486,['Sachse', 'Garland', 'Rockwall', 'Heath', 'Murphy', 'Wylie', 'Sunnyvale']),
 ('texas','Texas City',29.4337,-94.8927,['La Marque', 'Bayou Vista', 'Dickinson', 'Kemah', 'Hitchcock', 'Seabrook', 'Santa Fe']),
 ('texas','Port Arthur',29.8717,-93.9332,['Groves', 'Port Neches', 'Nederland', 'Bridge City', 'West Orange', 'Pinehurst', 'Vidor']),
 ('texas','Fulshear',29.6924,-95.8866,['Weston Lakes', 'Brookshire', 'Katy', 'Rosenberg', 'Richmond', 'East Bernard', 'Sugar Land']),
 ('texas','Galveston',29.3057,-94.7933,['Hitchcock', 'Bayou Vista', 'La Marque', 'Santa Fe', 'Texas City', 'Dickinson']),
 ('texas','Grapevine',32.935,-97.0759,['Southlake', 'Colleyville', 'Coppell', 'Euless', 'Trophy Club', 'Bedford', 'Flower Mound']),
 ('texas','Sherman',33.6286,-96.6267,['Howe', 'Denison', 'Pottsboro', 'Bells', 'Van Alstyne', 'Whitewright', 'Whitesboro']),
 ('texas','Huntsville',30.7005,-95.5549,['New Waverly', 'Willis', 'Trinity', 'Panorama Village', 'Montgomery', 'Conroe', 'Coldspring']),
 ('texas','Waxahachie',32.4025,-96.8445,['Red Oak', 'Oak Leaf', 'Midlothian', 'Ovilla', 'Glenn Heights', 'Palmer', 'Ennis']),
 ('texas','Weatherford',32.7532,-97.7719,['Hudson Oaks', 'Annetta', 'Willow Park', 'Aledo', 'Springtown', 'Azle', 'Lakeside']),
 ('texas','Princeton',33.1845,-96.5094,['Lowry Crossing', 'Fairview', 'Lucas', 'Melissa', 'Farmersville', 'McKinney', 'Wylie']),
 ('louisiana','Walker',30.4864,-90.8656,['Denham Springs', 'Livingston', 'Central', 'Baton Rouge', 'Baker', 'Gonzales', 'Port Allen']),
 ('louisiana','Abbeville',29.9754,-92.1272,['Erath', 'Delcambre', 'Maurice', 'Kaplan', 'Youngsville', 'Broussard', 'Lafayette']),
 ('louisiana','Mandeville',30.3767,-90.1011,['Covington', 'Abita Springs', 'Slidell', 'Ponchatoula', 'Pearl River']),
 ('louisiana','Crowley',30.2179,-92.3748,['Rayne', 'Kaplan', 'Church Point', 'Scott', 'Jennings', 'Maurice', 'Eunice']),
 ('louisiana','Bogalusa',30.7754,-89.8617,['Franklinton', 'Poplarville', 'Picayune', 'Folsom', 'Abita Springs', 'Covington', 'Pearl River']),
 ('louisiana','Jennings',30.224,-92.6583,['Welsh', 'Lake Arthur', 'Crowley', 'Iowa', 'Kinder']),
 ('louisiana','Bastrop',32.7749,-91.9078,['Sterlington', 'Monroe', 'Rayville', 'West Monroe', 'Crossett', 'Richwood', 'Farmerville']),
 ('louisiana','St. Gabriel',30.2552,-91.1004,['White Castle', 'Plaquemine', 'Gonzales', 'Addis', 'Donaldsonville', 'Baton Rouge', 'Brusly']),
 ('louisiana','Oakdale',30.8164,-92.6559,['Glenmora', 'Pine Prairie', 'Oberlin', 'Mamou', 'Basile', 'Elton', 'Lecompte']),
 ('louisiana','Franklin',29.7849,-91.5096,['Baldwin', 'Jeanerette', 'Patterson', 'Berwick', 'Morgan City']),
 ('alabama','Daphne',30.6279,-87.8721,['Spanish Fort', 'Fairhope', 'Loxley', 'Silverhill', 'Robertsdale', 'Mobile', 'Summerdale']),
 ('alabama','Enterprise',31.3255,-85.8461,['Level Plains', 'New Brockton', 'Daleville', 'Ozark', 'Elba', 'Newton', 'Hartford']),
 ('alabama','Foley',30.3971,-87.6685,['Elberta', 'Summerdale', 'Orange Beach', 'Gulf Shores', 'Robertsdale', 'Silverhill', 'Fairhope']),
 ('alabama','Albertville',34.2631,-86.2107,['Boaz', 'Guntersville', 'Sardis City', 'Crossville', 'Arab', 'Collinsville', 'Attalla']),
 ('alabama','Troy',31.802,-85.9671,['Brundidge', 'Luverne', 'Clio', 'Brantley', 'Elba', 'Union Springs', 'New Brockton']),
 ('alabama','Saraland',30.8546,-88.1098,['Satsuma', 'Prichard', 'Chickasaw', 'Creola', 'Semmes', 'Mobile', 'Spanish Fort']),
 ('alabama','Selma',32.417,-87.0357,['Valley Grande', 'White Hall', 'Autaugaville', 'Marion', 'Mosses', 'Uniontown']),
 ('alabama','Hartselle',34.4404,-86.9404,['Priceville', 'Decatur', 'Trinity', 'Triana', 'Cullman', 'Moulton', 'Madison']),
 ('alabama','Scottsboro',34.6446,-86.0482,['Sylvania', 'Rainsville', 'Henagar', 'Stevenson', 'New Hope']),
 ('alabama','Fort Payne',34.4573,-85.6894,['Rainsville', 'Sylvania', 'Henagar', 'Collinsville', 'Cedar Bluff', 'Summerville', 'Centre']),
 ('alabama','Jacksonville',33.8101,-85.7552,['Weaver', 'Anniston', 'Piedmont', 'Hokes Bluff', 'Glencoe', 'Heflin', 'Southside']),
 ('alabama','Ozark',31.4516,-85.645,['Newton', 'Daleville', 'Level Plains', 'Midland City', 'Enterprise', 'New Brockton', 'Headland']),
 ('alabama','Pell City',33.5603,-86.2636,['Riverside', 'Lincoln', 'Talladega', 'Odenville', 'Moody', 'Margaret', 'Vincent']),
 ('alabama','Eufaula',31.9099,-85.1527,['Georgetown-Quitman County', 'Clayton', 'Fort Gaines', 'Lumpkin', 'Cuthbert', 'Abbeville']),
 ('alabama','Pike Road',32.2736,-86.1189,['Montgomery', 'Wetumpka', 'Coosada', 'Millbrook', 'Tallassee', 'Prattville', 'Elmore']),
 ('kentucky','Georgetown',38.2602,-84.5349,['Midway', 'Paris', 'Cynthiana', 'Lexington-Fayette urban county', 'Versailles', 'Frankfort']),
 ('kentucky','Richmond',37.7291,-84.2994,['Berea', 'Lancaster', 'Irvine', 'Nicholasville', 'Winchester']),
 ('kentucky','Elizabethtown',37.704,-85.8789,['Radcliff', 'Vine Grove', 'Lebanon Junction', 'Hodgenville', 'Shepherdsville']),
 ('kentucky','Florence',38.9934,-84.6482,['Elsmere', 'Union', 'Erlanger', 'Crestview Hills', 'Edgewood', 'Lakeside Park', 'Villa Hills']),
 ('kentucky','Nicholasville',37.8923,-84.5656,['Wilmore', 'Lexington-Fayette urban county', 'Versailles', 'Harrodsburg', 'Richmond', 'Midway', 'Lancaster']),
 ('kentucky','Hopkinsville',36.8393,-87.4735,['Pembroke', 'Oak Grove', 'Elkton', 'Cadiz', 'Clarksville', 'Guthrie', 'White Plains']),
 ('kentucky','Jeffersontown',38.2055,-85.5697,['Hurstbourne Acres', 'Douglass Hills', 'Hurstbourne', 'Middletown', 'Lyndon', 'Anchorage', 'St. Matthews']),
 ('kentucky','Frankfort',38.195,-84.8659,['Midway', 'Lawrenceburg', 'Versailles', 'Georgetown', 'Shelbyville', 'Eminence']),
 ('kentucky','Ashland',38.4595,-82.6451,['Coal Grove', 'Catlettsburg', 'South Point', 'Russell', 'Kenova', 'Ironton', 'Flatwoods']),
 ('kentucky','Madisonville',37.341,-87.5035,['Providence', 'Dawson Springs', 'Sebree', 'Greenville', 'Central City']),
 ('kentucky','Winchester',38.0024,-84.1906,['Mount Sterling', 'Paris', 'Lexington-Fayette urban county', 'Jeffersonville', 'Richmond', 'Stanton', 'Nicholasville']),
 ('kentucky','Mount Washington',38.0426,-85.556,['Pioneer Village', 'Hillview', 'Shepherdsville', 'Louisville/Jefferson County metro government', 'Jeffersontown', 'Hurstbourne Acres', 'Douglass Hills']),
 ('kentucky','Murray',36.6142,-88.3221,['Puryear', 'Benton', 'Mayfield', 'Paris', 'Dover']),
 ('kentucky','Shelbyville',38.2076,-85.2293,['Simpsonville', 'Eminence', 'La Grange', 'Pewee Valley', 'Middletown', 'Crestwood', 'Anchorage']),
 ('kentucky','Danville',37.6393,-84.776,['Junction City', 'Harrodsburg', 'Stanford', 'Lancaster', 'Wilmore', 'Nicholasville']),
 ('tennessee','Smyrna',35.969,-86.5286,['La Vergne', 'Nolensville', 'Murfreesboro', 'Brentwood', 'Mount Juliet', 'Oak Hill', 'Berry Hill']),
 ('tennessee','Spring Hill',35.7466,-86.9168,["Thompson's Station", "Columbia", "Franklin", "Chapel Hill", "Brentwood", "Nolensville", "Fairview"]),
 ('tennessee','Bartlett',35.2342,-89.8203,['Lakeland', 'Millington', 'Arlington', 'Germantown', 'Memphis', 'Atoka', 'Munford']),
 ('tennessee','Collierville',35.0489,-89.6971,['Piperton', 'Germantown', 'Olive Branch', 'Arlington', 'Bartlett', 'Lakeland', 'Oakland']),
 ('tennessee','Oak Ridge',35.9665,-84.2905,['Oliver Springs', 'Farragut', 'Lenoir City', 'Clinton', 'Kingston', 'Harriman', 'Loudon']),
 ('tennessee','Bristol',36.5585,-82.217,['Bristol', 'Bluff City', 'Elizabethton', 'Abingdon', 'Johnson City', 'Kingsport', 'Gate City']),
 ('tennessee','Springfield',36.4936,-86.8722,['Greenbrier', 'Coopertown', 'Ridgetop', 'Millersville', 'Cross Plains', 'White House', 'Pleasant View']),
 ('tennessee','Goodlettsville',36.333,-86.7042,['Millersville', 'Ridgetop', 'Hendersonville', 'Greenbrier', 'White House', 'Nashville-Davidson', 'Gallatin']),
 ('tennessee','Dyersburg',36.0468,-89.378,['Newbern', 'Halls', 'Ridgely', 'Caruthersville', 'Dyer']),
 ('tennessee','McMinnville',35.6863,-85.7812,['Morrison', 'Altamont', 'Spencer', 'Woodbury', 'Smithville', 'Manchester', 'Gruetli-Laager']),
 ('tennessee','Portland',36.5975,-86.5266,['Franklin', 'Cross Plains', 'White House', 'Gallatin', 'Westmoreland', 'Millersville', 'Ridgetop']),
 ('tennessee','Manchester',35.4641,-86.0729,['Tullahoma', 'Estill Springs', 'Decherd', 'Winchester', 'Lynchburg', 'Cowan', 'Shelbyville']),
 ('tennessee','Lewisburg',35.4516,-86.7907,['Cornersville', 'Chapel Hill', 'Columbia', 'Shelbyville', 'Eagleville', 'Spring Hill', 'Pulaski']),
 ('tennessee','Soddy-Daisy',35.2616,-85.1721,['Lakesite', 'Walden', 'Red Bank', 'Signal Mountain', 'Graysville', 'Chattanooga', 'Dunlap']),
 ('tennessee','Lawrenceburg',35.2497,-87.3325,['Loretto', 'Pulaski', 'St. Joseph', 'Lexington', 'Mount Pleasant', 'Collinwood', 'Hohenwald']),
 ('ohio','Akron',41.0805,-81.5214,['Tallmadge', 'Munroe Falls', 'Mogadore', 'Silver Lake', 'Fairlawn', 'Lakemore', 'Barberton']),
 ('ohio','Canton',40.8077,-81.3672,['East Canton', 'North Canton', 'Louisville', 'Massillon', 'Navarre', 'Hartville', 'Green']),
 ('ohio','Lorain',41.4388,-82.1797,['Amherst', 'Sheffield', 'Sheffield Lake', 'Elyria', 'South Amherst', 'Vermilion', 'North Ridgeville']),
 ('ohio','Hamilton',39.3943,-84.5655,['New Miami', 'Fairfield', 'Forest Park', 'Trenton', 'Springdale', 'Greenhills', 'Glendale']),
 ('ohio','Youngstown',41.0991,-80.6459,['Campbell', 'Struthers', 'Girard', 'Poland', 'Hubbard', 'McDonald', 'Canfield']),
 ('ohio','Springfield',39.9289,-83.7942,['Enon', 'Yellow Springs', 'South Charleston', 'New Carlisle', 'Cedarville', 'Urbana', 'Fairborn']),
 ('ohio','Middletown',39.503,-84.3649,['Monroe', 'Franklin', 'Trenton', 'Carlisle', 'Springboro', 'Germantown', 'Lebanon']),
 ('ohio','Newark',40.0715,-82.4242,['Heath', 'Granville', 'Hebron', 'Buckeye Lake', 'Utica', 'Johnstown', 'Pataskala']),
 ('ohio','Dublin',40.1133,-83.1458,['Powell', 'Hilliard', 'Worthington', 'Plain City', 'Upper Arlington', 'Grandview Heights', 'Minerva Park']),
 ('ohio','Mansfield',40.7667,-82.5308,['Ontario', 'Lexington', 'Bellville', 'Shelby', 'Crestline', 'Ashland', 'Galion']),
 ('ohio','Mentor',41.6902,-81.3359,['Mentor-on-the-Lake', 'Painesville', 'Willoughby', 'Fairport Harbor', 'Eastlake', 'Kirtland', 'Willowick']),
 ('ohio','Delaware',40.2865,-83.0749,['Powell', 'Sunbury', 'Dublin', 'Worthington', 'Westerville', 'Richwood', 'Marysville']),
 ('ohio','Strongsville',41.313,-81.8317,['Middleburg Heights', 'Berea', 'North Royalton', 'Brunswick', 'Olmsted Falls', 'Parma Heights', 'Brook Park']),
 ('ohio','Lancaster',39.7252,-82.6052,['Baltimore', 'Bremen', 'Lithopolis', 'Pickerington', 'Canal Winchester', 'Buckeye Lake', 'Logan']),
 ('ohio','Findlay',41.0474,-83.6381,['McComb', 'North Baltimore', 'Fostoria', 'Carey', 'Bluffton', 'Leipsic', 'Deshler']),
 ('texas','Corpus Christi',27.7543,-97.1734,['Port Aransas', 'Ingleside', 'Aransas Pass', 'Portland', 'Gregory', 'Taft', 'Rockport']),
 ('texas','Plano',33.0508,-96.7479,['Richardson', 'Allen', 'Parker', 'Addison', 'Frisco', 'Murphy', 'The Colony']),
 ('texas','Grand Prairie',32.6861,-97.0208,['Arlington', 'Duncanville', 'Dalworthington Gardens', 'Cedar Hill', 'Pantego', 'Cockrell Hill', 'Mansfield']),
 ('texas','Denton',33.2174,-97.1413,['Krum', 'Corinth', 'Shady Shores', 'Argyle', 'Cross Roads', 'Copper Canyon', 'Bartonville']),
 ('texas','Killeen',31.0777,-97.732,["Harker Heights", "Nolanville", "Copperas Cove", "Salado", "Belton", "Morgan's Point Resort", "Jarrell"]),
 ('texas','Pasadena',29.655,-95.1511,['Deer Park', 'South Houston', 'La Porte', 'Taylor Lake Village', 'Galena Park', 'Shoreacres', 'Nassau Bay']),
 ('texas','Waco',31.558,-97.1898,['Beverly Hills', 'Woodway', 'Bellmead', 'Lacy-Lakeview', 'Hewitt', 'Robinson', 'Lorena']),
 ('texas','Round Rock',30.5261,-97.6635,['Pflugerville', 'Hutto', 'Cedar Park', 'Georgetown', 'Leander', 'Manor', 'Taylor']),
 ('texas','College Station',30.5852,-96.2964,['Bryan', 'Navasota', 'Somerville', 'Caldwell', 'Hearne']),
 ('texas','New Braunfels',29.6993,-98.1151,['Cibolo', 'Garden Ridge', 'Seguin', 'Schertz', 'Selma', 'Universal City', 'San Marcos']),
 ('texas','Conroe',30.3287,-95.4846,['Panorama Village', 'Willis', 'Shenandoah', 'Oak Ridge North', 'Montgomery', 'Magnolia', 'Tomball']),
 ('texas','Beaumont',30.0849,-94.1453,['Vidor', 'Nederland', 'Lumberton', 'Port Neches', 'Sour Lake', 'Groves', 'Silsbee']),
 ('texas','Sugar Land',29.5928,-95.6338,['Stafford', 'Meadows Place', 'Missouri City', 'Richmond', 'Arcola', 'Rosenberg', 'Bellaire']),
 ('texas','Wichita Falls',33.9067,-98.5258,['Lakeside City', 'Iowa Park', 'Holliday', 'Burkburnett', 'Henrietta', 'Archer City', 'Electra']),
 ('texas','Temple',31.1049,-97.3885,["Morgan's Point Resort", "Belton", "Troy", "Little River-Academy", "Nolanville", "Salado", "Moody"]),
 ('louisiana','New Orleans',30.0534,-89.9345,['Gretna', 'Westwego', 'Harahan', 'Slidell', 'Kenner']),
 ('louisiana','Kenner',30.0102,-90.2548,['Harahan', 'Westwego', 'Gretna', 'New Orleans', 'Jean Lafitte']),
 ('louisiana','Alexandria',31.2934,-92.4702,['Pineville', 'Woodworth', 'Ball', 'Boyce', 'Lecompte', 'Colfax', 'Glenmora']),
 ('louisiana','Houma',29.5787,-90.708,['Lockport', 'Thibodaux', 'Golden Meadow']),
 ('louisiana','Central',30.5593,-91.0355,['Denham Springs', 'Baker', 'Baton Rouge', 'Zachary', 'Walker', 'Port Allen', 'Brusly']),
 ('louisiana','Slidell',30.2889,-89.7829,['Pearl River', 'Picayune', 'New Orleans', 'Abita Springs', 'Mandeville']),
 ('louisiana','New Iberia',30.0055,-91.8203,['St. Martinville', 'Jeanerette', 'Delcambre', 'Broussard', 'Youngsville', 'Erath', 'Abbeville']),
 ('louisiana','Hammond',30.5056,-90.4565,['Ponchatoula', 'Independence', 'Amite City', 'Livingston', 'Covington']),
 ('louisiana','Ruston',32.533,-92.6353,['Grambling', 'Choudrant', 'Simsboro', 'Dubach', 'Arcadia', 'Bernice', 'Jonesboro']),
 ('louisiana','Zachary',30.6644,-91.1658,['Baker', 'Central', 'Jackson', 'Port Allen', 'Baton Rouge', 'New Roads', 'Denham Springs']),
 ('louisiana','Gretna',29.9109,-90.0517,['Westwego', 'Harahan', 'Jean Lafitte', 'New Orleans', 'Kenner']),
 ('louisiana','Natchitoches',31.7348,-93.1009,['Campti', 'Coushatta', 'Many', 'Colfax', 'Winnfield']),
 ('louisiana','Thibodaux',29.7949,-90.8146,['Houma', 'Lutcher', 'Gramercy', 'Lockport', 'Donaldsonville', 'Morgan City', 'Berwick']),
 ('louisiana','Opelousas',30.5249,-92.0817,['Port Barre', 'Sunset', 'Church Point', 'Carencro', 'Ville Platte', 'Scott', 'Breaux Bridge']),
 ('louisiana','Gonzales',30.2127,-90.9224,['Sorrento', 'Donaldsonville', 'St. Gabriel', 'White Castle', 'Lutcher', 'Gramercy', 'Denham Springs']),
 ('tennessee','Jackson',35.6542,-88.8353,['Three Way', 'Medina', 'Humboldt', 'Bells', 'Henderson', 'Alamo', 'Milan']),
 ('tennessee','Dickson',36.0633,-87.3688,['Burns', 'Charlotte', 'White Bluff', 'Kingston Springs', 'Fairview', 'McEwen', 'Centerville']),
 ('tennessee','Columbia',35.6256,-87.0442,["Mount Pleasant", "Spring Hill", "Thompson's Station", "Lewisburg", "Chapel Hill"]),
 ('tennessee','Franklin',35.914,-86.8522,["Brentwood", "Thompson's Station", "Nolensville", "Forest Hills", "Oak Hill", "Spring Hill", "Belle Meade"]),
 ('tennessee','Gallatin',36.3815,-86.467,['Hendersonville', 'White House', 'Mount Juliet', 'Millersville', 'Goodlettsville', 'Lebanon', 'Portland']),
 ('tennessee','Lebanon',36.1994,-86.3446,['Mount Juliet', 'Watertown', 'Gallatin', 'Hendersonville', 'Hartsville', 'La Vergne', 'Smyrna']),
 ('tennessee','Cleveland',35.18,-84.8713,['Collegedale', 'Lakesite', 'Soddy-Daisy', 'Varnell', 'Graysville']),
 ('tennessee','Maryville',35.7478,-83.9802,['Alcoa', 'Louisville', 'Farragut', 'Knoxville', 'Lenoir City', 'Vonore', 'Loudon']),
 ('tennessee','Sevierville',35.8897,-83.5799,['Pigeon Forge', 'Gatlinburg', 'Dandridge', 'Jefferson City', 'Blaine', 'Knoxville', 'Newport']),
 ('tennessee','Morristown',36.2044,-83.3,['White Pine', 'Bean Station', 'Jefferson City', 'Dandridge', 'Newport', 'Mosheim', 'Rogersville']),
 ('tennessee','Athens',35.4568,-84.6045,['Englewood', 'Etowah', 'Decatur', 'Sweetwater', 'Madisonville', 'Spring City']),
 ('tennessee','Cookeville',36.1469,-85.5127,['Algood', 'Baxter', 'Monterey', 'Sparta', 'Livingston', 'Smithville']),
 ('georgia','Tifton',31.4621,-83.5205,['Omega', 'Enigma', 'Lenox', 'Sycamore', 'Poulan', 'Norman Park', 'Ocilla']),
 ('georgia','Waycross',31.211,-82.3577,['Blackshear', 'Patterson', 'Nahunta', 'Alma', 'Homerville', 'Nicholls', 'Screven']),
 ('georgia','Statesboro',32.4377,-81.7756,['Brooklet', 'Metter', 'Claxton', 'Hagan', 'Pembroke', 'Sylvania', 'Guyton']),
 ('georgia','Brunswick',31.1361,-81.4669,['Darien', 'Woodbine', 'St. Marys', 'Kingsland']),
 ('georgia','Thomasville',30.8394,-83.9788,['Boston', 'Cairo', 'Meigs', 'Monticello', 'Pelham', 'Quitman', 'Moultrie']),
 ('georgia','Rome',34.2661,-85.1861,['Adairsville', 'Euharlee', 'Aragon', 'Cedartown', 'Summerville', 'Rockmart', 'Trion']),
 ('georgia','Dalton',34.7679,-84.9728,['Varnell', 'Chatsworth', 'Ringgold', 'LaFayette', 'Calhoun', 'Fort Oglethorpe', 'Chickamauga']),
 ('georgia','Cartersville',34.1646,-84.8017,['Emerson', 'Euharlee', 'Acworth', 'Kennesaw', 'Adairsville', 'Aragon', 'Woodstock']),
 ('georgia','Marietta',33.9536,-84.5425,['Smyrna', 'Kennesaw', 'Mableton', 'Powder Springs', 'Sandy Springs', 'Woodstock', 'Acworth']),
 ('georgia','Canton',34.2472,-84.4907,['Holly Springs', 'Ball Ground', 'Woodstock', 'Milton', 'Jasper', 'Roswell', 'Emerson']),
 ('georgia','Gainesville',34.2901,-83.8291,['Oakwood', 'Flowery Branch', 'Lula', 'Pendergrass', 'Braselton', 'Hoschton', 'Buford']),
 ('alabama','Hoover',33.3751,-86.8094,['Indian Springs Village', 'Pelham', 'Homewood', 'Vestavia Hills', 'Helena', 'Lipscomb', 'Midfield']),
 ('alabama','Alabaster',33.2144,-86.8231,['Helena', 'Montevallo', 'Calera', 'Pelham', 'Indian Springs Village', 'Hoover', 'Columbiana']),
 ('alabama','Pelham',33.3218,-86.7422,['Indian Springs Village', 'Hoover', 'Chelsea', 'Helena', 'Alabaster', 'Vestavia Hills', 'Homewood']),
 ('alabama','Bessemer',33.3709,-86.9715,['Hueytown', 'Lipscomb', 'Brighton', 'Midfield', 'Fairfield', 'Helena', 'Pleasant Grove']),
 ('alabama','Trussville',33.6552,-86.5632,['Clay', 'Argo', 'Moody', 'Margaret', 'Pinson', 'Center Point', 'Springville']),
 ('alabama','Cullman',34.1769,-86.8407,['Good Hope', 'Hanceville', 'Holly Pond', 'Falkville', 'Blountsville', 'Hartselle', 'Cleveland']),
 ('alabama','Madison',34.7105,-86.7623,['Huntsville', 'Triana', 'Athens', 'Priceville', 'Decatur', 'Owens Cross Roads', 'Trinity']),
 ('alabama','Athens',34.779,-86.9508,['Madison', 'Decatur', 'Trinity', 'Huntsville', 'Triana', 'Priceville']),
 ('alabama','Decatur',34.573,-86.9899,['Trinity', 'Priceville', 'Hartselle', 'Triana', 'Athens', 'Madison', 'Moulton']),
 ('alabama','Auburn',32.6078,-85.4947,['Opelika', 'Notasulga', 'Camp Hill', 'Tuskegee', 'La Fayette', 'Valley', 'Dadeville']),
 ('alabama','Opelika',32.6607,-85.3789,['Auburn', 'Valley', 'La Fayette', 'Lanett', 'Smiths Station', 'West Point']),
 ('alabama','Alexander City',32.9167,-85.9406,['Jacksons Gap', 'Dadeville', 'New Site', 'Goodwater', 'Camp Hill', 'Eclectic', 'Ashland']),
 ('alabama','Talladega',33.4318,-86.0995,['Lincoln', 'Pell City', 'Riverside', 'Childersburg', 'Oxford', 'Vincent', 'Ashland']),
 ('alabama','Florence',34.8298,-87.6622,['St. Florian', 'Sheffield', 'Muscle Shoals', 'Killen', 'Tuscumbia', 'Littleville', 'St. Joseph']),
 ('alabama','Jasper',33.8511,-87.2683,['Cordova', 'Parrish', 'Oakman', 'Dora', 'Sumiton', 'Carbon Hill', 'Double Springs']),
 ('alabama','Oxford',33.5964,-85.8682,['Anniston', 'Weaver', 'Lincoln', 'Jacksonville', 'Talladega', 'Heflin', 'Ragland']),
 ('alabama','Prattville',32.449,-86.4494,['Millbrook', 'Coosada', 'Elmore', 'Deatsville', 'Autaugaville', 'Montgomery', 'Wetumpka']),
 ('georgia','Newnan',33.3758,-84.7773,['Grantville', 'Peachtree City', 'Palmetto', 'Tyrone', 'Senoia', 'Chattahoochee Hills', 'Hogansville']),
 ('georgia','Griffin',33.2432,-84.2719,['Hampton', 'Locust Grove', 'Lovejoy', 'Barnesville', 'McDonough', 'Senoia', 'Jackson']),
 ('georgia','McDonough',33.4422,-84.151,['Locust Grove', 'Stockbridge', 'Hampton', 'Lovejoy', 'Jonesboro', 'Morrow', 'Jackson']),
 ('georgia','Douglasville',33.7368,-84.7011,['Austell', 'Mableton', 'Powder Springs', 'South Fulton', 'Hiram', 'Chattahoochee Hills', 'Villa Rica']),
 ('georgia','LaGrange',33.027,-85.0383,['West Point', 'Hogansville', 'Lanett', 'Valley', 'Grantville', 'Hamilton', 'Roanoke']),
 ('georgia','Warner Robins',32.5971,-83.6539,['Centerville', 'Byron', 'Perry', 'Fort Valley', 'Macon']),
 ('tennessee','Kingsport',36.5194,-82.5434,['Mount Carmel', 'Gate City', 'Church Hill', 'Johnson City', 'Bluff City', 'Jonesborough', 'Surgoinsville']),
 ('tennessee','Johnson City',36.3423,-82.3809,['Jonesborough', 'Elizabethton', 'Unicoi', 'Bluff City', 'Erwin', 'Kingsport', 'Bristol']),
 ('tennessee','Crossville',35.9534,-85.0302,['Crab Orchard', 'Monterey', 'Spring City', 'Rockwood', 'Sparta', 'Pikeville', 'Harriman']),
 ('tennessee','Tullahoma',35.3733,-86.2183,['Estill Springs', 'Lynchburg', 'Manchester', 'Decherd', 'Winchester', 'Shelbyville', 'Cowan']),
 ('tennessee','Shelbyville',35.5015,-86.4517,['Lynchburg', 'Tullahoma', 'Chapel Hill', 'Lewisburg', 'Manchester']),
 ('tennessee','Nashville',36.1627,-86.7816,['Murfreesboro','Franklin','Hendersonville','Lebanon','Mount Juliet','Gallatin','Smyrna','Dickson']),
 ('tennessee','Memphis',35.1495,-90.0490,['Bartlett','Collierville','Germantown','Millington','Arlington','Lakeland','Oakland']),
 ('tennessee','Knoxville',35.9606,-83.9207,['Maryville','Oak Ridge','Farragut','Powell','Sevierville','Lenoir City','Clinton']),
 ('tennessee','Chattanooga',35.0456,-85.3097,['Cleveland','Ooltewah','Soddy-Daisy','Hixson','East Ridge','Dayton']),
 ('tennessee','Clarksville',36.5298,-87.3595,['Springfield','Ashland City','Dover','Pleasant View','Erin','Cunningham']),
 ('kentucky','Louisville',38.2527,-85.7585,['Shepherdsville','Mount Washington','La Grange','Shelbyville','Bardstown','Jeffersontown']),
 ('kentucky','Lexington',38.0406,-84.5037,['Georgetown','Nicholasville','Richmond','Winchester','Versailles','Paris','Frankfort']),
 ('kentucky','Bowling Green',36.9685,-86.4808,['Franklin','Glasgow','Russellville','Scottsville','Smiths Grove','Morgantown']),
 ('kentucky','Owensboro',37.7719,-87.1112,['Henderson','Philpot','Hartford','Hawesville','Calhoun','Utica']),
 ('kentucky','Paducah',37.0834,-88.6000,['Mayfield','Benton','Murray','Calvert City','Lone Oak','Kevil']),
 ('ohio','Columbus',39.9612,-82.9988,['Dublin','Westerville','Grove City','Delaware','Newark','Lancaster','Marysville']),
 ('ohio','Cleveland',41.4993,-81.6944,['Parma','Strongsville','Mentor','Elyria','Medina','Chardon','Brunswick']),
 ('ohio','Cincinnati',39.1031,-84.5120,['Hamilton','Mason','Fairfield','Lebanon','Batavia','Milford','Harrison']),
 ('ohio','Dayton',39.7589,-84.1916,['Kettering','Beavercreek','Huber Heights','Xenia','Troy','Springfield','Miamisburg']),
 ('ohio','Toledo',41.6528,-83.5379,['Perrysburg','Sylvania','Maumee','Oregon','Bowling Green','Swanton']),
 ('indiana','Indianapolis',39.7684,-86.1581,['Carmel','Fishers','Greenwood','Noblesville','Plainfield','Brownsburg','Greenfield']),
 ('indiana','Fort Wayne',41.0793,-85.1394,['New Haven','Huntertown','Auburn','Columbia City','Decatur','Bluffton']),
 ('indiana','Evansville',37.9716,-87.5711,['Newburgh','Boonville','Princeton','Mount Vernon','Haubstadt','Chandler']),
 ('indiana','South Bend',41.6764,-86.2520,['Mishawaka','Granger','Elkhart','Goshen','Plymouth','La Porte']),
 ('indiana','Bloomington',39.1653,-86.5264,['Ellettsville','Bedford','Martinsville','Nashville','Spencer','Mooresville']),
 ('texas','Dallas',32.7767,-96.7970,['Plano','Garland','Mesquite','McKinney','Rockwall','Waxahachie','Forney','Terrell']),
 ('texas','Fort Worth',32.7555,-97.3308,['Arlington','Weatherford','Burleson','Cleburne','Granbury','Azle','Mansfield']),
 ('texas','Houston',29.7604,-95.3698,['Katy','Conroe','Cypress','Tomball','Pearland','Baytown','Magnolia','Rosenberg']),
 ('texas','San Antonio',29.4241,-98.4936,['New Braunfels','Boerne','Seguin','Schertz','Floresville','Castroville']),
 ('texas','Austin',30.2672,-97.7431,['Round Rock','Georgetown','Cedar Park','Leander','Bastrop','Dripping Springs','Kyle']),
 ('texas','Tyler',32.3513,-95.3011,['Longview','Whitehouse','Lindale','Bullard','Kilgore','Jacksonville','Athens']),
 ('oklahoma','Oklahoma City',35.4676,-97.5164,['Edmond','Moore','Yukon','Mustang','Midwest City','Choctaw','Piedmont']),
 ('oklahoma','Tulsa',36.1540,-95.9928,['Broken Arrow','Owasso','Bixby','Sand Springs','Sapulpa','Claremore','Jenks']),
 ('oklahoma','Norman',35.2226,-97.4395,['Noble','Purcell','Blanchard','Newcastle','Goldsby','Lexington']),
 ('oklahoma','Lawton',34.6036,-98.3959,['Cache','Elgin','Duncan','Fletcher','Geronimo','Walters']),
 ('oklahoma','Stillwater',36.1156,-97.0584,['Perkins','Cushing','Perry','Guthrie','Glencoe','Morrison']),
 ('arkansas','Little Rock',34.7465,-92.2896,['North Little Rock','Sherwood','Maumelle','Bryant','Benton','Jacksonville','Cabot']),
 ('arkansas','Conway',35.0887,-92.4421,['Greenbrier','Vilonia','Mayflower','Morrilton','Wooster','Enola']),
 ('arkansas','Hot Springs',34.5037,-93.0552,['Hot Springs Village','Lake Hamilton','Malvern','Arkadelphia','Royal','Pearcy']),
 ('arkansas','Fayetteville',36.0822,-94.1719,['Springdale','Rogers','Bentonville','Farmington','Prairie Grove','Elkins']),
 ('arkansas','Jonesboro',35.8423,-90.7043,['Brookland','Bono','Paragould','Trumann','Lake City','Bay']),
 ('kansas','Wichita',37.6872,-97.3301,['Derby','Andover','Haysville','Maize','Goddard','Newton','El Dorado']),
 ('kansas','Topeka',39.0473,-95.6752,['Auburn','Silver Lake','Rossville','Holton','Carbondale','Meriden']),
 ('kansas','Overland Park',38.9822,-94.6708,['Olathe','Shawnee','Lenexa','Gardner','Spring Hill','Paola','Leawood']),
 ('kansas','Lawrence',38.9717,-95.2353,['Eudora','Baldwin City','Tonganoxie','Ottawa','De Soto','Lecompton']),
 ('kansas','Manhattan',39.1836,-96.5717,['Junction City','Wamego','Ogden','St. George','Riley','Abilene']),
 ('missouri','Kansas City',39.0997,-94.5786,["Lee's Summit",'Independence','Blue Springs','Liberty','Raymore','Grain Valley','Belton']),
 ('missouri','St. Louis',38.6270,-90.1994,["O'Fallon",'St. Charles','Wentzville','Arnold','Festus','Chesterfield','Troy']),
 ('missouri','Springfield',37.2090,-93.2923,['Nixa','Ozark','Republic','Battlefield','Rogersville','Willard','Marshfield']),
 ('missouri','Columbia',38.9517,-92.3341,['Ashland','Fulton','Boonville','Centralia','Hallsville','Moberly']),
 ('missouri','Joplin',37.0842,-94.5133,['Webb City','Carthage','Neosho','Carl Junction','Seneca','Carterville']),
]
TYPES = ['MLY-PRCP-NORMAL', 'MLY-TMAX-NORMAL', 'MLY-TMIN-NORMAL', 'MLY-SNOW-NORMAL',
         'MLY-PRCP-AVGNDS-GE010HI', 'MLY-TMIN-AVGNDS-LSTH032', 'MLY-TMAX-AVGNDS-GRTH090']


def get(url, tries=4):
    for i in range(tries):
        r = subprocess.run(['curl', '-sS', '--max-time', '45', '-H', UA, '-H', 'Accept: application/json', url], capture_output=True, text=True)
        try:
            return json.loads(r.stdout)
        except Exception:
            time.sleep(2 + 3 * i)
    raise RuntimeError('no JSON from ' + url)


def miles(a, b, c, d):
    p = math.pi / 180
    h = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 3958.8 * 2 * math.asin(math.sqrt(h))


def num(v):
    try:
        f = float(v)
        return None if f <= -99 else f
    except Exception:
        return None


def normals(lat, lon):
    best = None
    for pad in (0.3, 0.6, 1.0):
        q = urllib.parse.urlencode({'dataset': 'normals-monthly-1991-2020', 'bbox': f'{lat+pad},{lon-pad},{lat-pad},{lon+pad}', 'dataTypes': 'MLY-TMAX-NORMAL', 'limit': 60})
        res = get('https://www.ncei.noaa.gov/access/services/search/v1/data?' + q).get('results', [])
        cands = []
        for r in res:
            st = r['stations'][0]; lo, la = r['location']['coordinates']
            d = miles(lat, lon, la, lo)
            cands.append((d - (6 if st['id'].startswith('USW') else 0), d, st['id'], st['name']))  # prefer first-order (airport) stations when close
        for _, d, sid, name in sorted(cands):
            q = urllib.parse.urlencode({'dataset': 'normals-monthly-1991-2020', 'stations': sid, 'dataTypes': ','.join(TYPES), 'format': 'json', 'startDate': '0001-01-01', 'endDate': '9996-12-31', 'units': 'standard'})
            rows = get('https://www.ncei.noaa.gov/access/services/data/v1?' + q)
            rows = sorted(rows, key=lambda x: x['DATE'])
            if len(rows) != 12: continue
            m = {k: [num(x.get(k)) for x in rows] for k in TYPES}
            if any(v is None for k in TYPES[:3] for v in m[k]): continue
            best = {'station': name.replace(', ' + name.split(', ')[-1], '').title() if ', ' in name else name.title(), 'stationId': sid, 'stationMiles': round(d, 1),
                    'rain': m[TYPES[0]], 'hi': m[TYPES[1]], 'lo': m[TYPES[2]], 'snow': m[TYPES[3]], 'wetDays': m[TYPES[4]], 'frzNights': m[TYPES[5]], 'hotDays': m[TYPES[6]]}
            break
        if best: break
    return best


def main():
    data = json.load(open(OUT)) if os.path.exists(OUT) else {}
    for st, name, lat, lon, near in CITIES:
        slug = name.lower().replace('.', '').replace("'", '').replace(' ', '-')
        key = f'{st}/{slug}'
        if key in data and data[key].get('normals'):
            data[key]['near'] = near; continue
        p = get(f'https://api.weather.gov/points/{lat},{lon}')['properties']
        rl = p['relativeLocation']['properties']
        county = get(p['county'])['properties']['name']
        n = normals(lat, lon)
        data[key] = {'st': st, 'slug': slug, 'name': name, 'lat': lat, 'lon': lon, 'near': near, 'county': county,
                     'grid': [p['gridId'], p['gridX'], p['gridY']], 'tz': p['timeZone'],
                     'nwsPlace': rl['city'] + ', ' + rl['state'], 'nwsMiles': round(rl['distance']['value'] / 1609.34, 1), 'normals': n}
        print(key, '|', county, '|', data[key]['nwsPlace'], data[key]['nwsMiles'], 'mi |', (n or {}).get('station'), (n or {}).get('stationMiles'), flush=True)
        json.dump(data, open(OUT, 'w'), indent=1)
    json.dump(data, open(OUT, 'w'), indent=1)
    print('cities', len(data))


if __name__ == '__main__':
    main()
