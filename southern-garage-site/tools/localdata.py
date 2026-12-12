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
 ('alabama','Gadsden',34.0066,-86.0161,['Attalla', 'Glencoe', 'Rainbow City', 'Southside', 'Hokes Bluff', 'Sardis City', 'Boaz']),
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
