import { DestinationMeta, matchPackageToDestination } from './destinationsData';
import { TourPackage } from '../types/tour';
import { CityLandingPage } from '../types/cms';

import { EXTRA_INDIAN_CITIES, KOLKATA_LOCAL_AREAS } from './kolkataLocalAreas';
import { ALL_INDIA_EXTRA_LOCATIONS } from './allIndiaLocations';

export { KOLKATA_LOCAL_AREAS };

export interface IndianMajorCity {
  name: string;
  slug: string;
  state: string;
  region: 'North' | 'East' | 'West' | 'South' | 'Central' | 'North-East';
  tier: 'metro' | 'major';
  airportName: string;
  airportCode: string;
  railwayStations: string;
  highwayCorridor: string;
  isLocality?: boolean;
  parentCity?: string;
}

const RAW_INDIAN_MAJOR_CITIES: IndianMajorCity[] = [
  // ================= TOP METROS (10) =================
  { name: 'Kolkata', slug: 'kolkata', state: 'West Bengal', region: 'East', tier: 'metro', airportName: 'Netaji Subhas Chandra Bose International Airport', airportCode: 'CCU', railwayStations: 'Howrah (HWH), Sealdah (SDAH) & Kolkata Terminal (KOAA)', highwayCorridor: 'NH-19 Grand Trunk Corridor via Patna, Varanasi & Delhi' },
  { name: 'Delhi', slug: 'delhi', state: 'Delhi NCR', region: 'North', tier: 'metro', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'New Delhi (NDLS), Old Delhi (DLI) & Hazrat Nizamuddin (NZM)', highwayCorridor: 'NH-44 North-South Expressway via Ambala & Pathankot' },
  { name: 'Mumbai', slug: 'mumbai', state: 'Maharashtra', region: 'West', tier: 'metro', airportName: 'Chhatrapati Shivaji Maharaj International Airport', airportCode: 'BOM', railwayStations: 'Mumbai Central (MMCT), Bandra Terminus (BDTS) & CSMT', highwayCorridor: 'Western Express & NH-48 corridor via Vadodara & Udaipur' },
  { name: 'Bengaluru', slug: 'bengaluru', state: 'Karnataka', region: 'South', tier: 'metro', airportName: 'Kempegowda International Airport', airportCode: 'BLR', railwayStations: 'KSR Bengaluru City (SBC) & Yesvantpur (YPR)', highwayCorridor: 'NH-44 North-Bound Expressway corridor' },
  { name: 'Chennai', slug: 'chennai', state: 'Tamil Nadu', region: 'South', tier: 'metro', airportName: 'Chennai International Airport', airportCode: 'MAA', railwayStations: 'MGR Chennai Central (MAS) & Chennai Egmore (MS)', highwayCorridor: 'NH-16 & NH-44 National Highway network' },
  { name: 'Hyderabad', slug: 'hyderabad', state: 'Telangana', region: 'South', tier: 'metro', airportName: 'Rajiv Gandhi International Airport', airportCode: 'HYD', railwayStations: 'Secunderabad (SC), Hyderabad Deccan (HYB) & Kacheguda (KCG)', highwayCorridor: 'NH-44 Central-North Express Corridor via Nagpur' },
  { name: 'Pune', slug: 'pune', state: 'Maharashtra', region: 'West', tier: 'metro', airportName: 'Pune International Airport', airportCode: 'PNQ', railwayStations: 'Pune Junction (PUNE)', highwayCorridor: 'Mumbai-Pune Expressway & NH-48 corridor' },
  { name: 'Ahmedabad', slug: 'ahmedabad', state: 'Gujarat', region: 'West', tier: 'metro', airportName: 'Sardar Vallabhbhai Patel International Airport', airportCode: 'AMD', railwayStations: 'Ahmedabad Junction / Kalupur (ADI) & Sabarmati (SBI)', highwayCorridor: 'NH-48 & Amritsar-Jamnagar Expressway corridor' },
  { name: 'Jaipur', slug: 'jaipur', state: 'Rajasthan', region: 'North', tier: 'metro', airportName: 'Jaipur International Airport', airportCode: 'JAI', railwayStations: 'Jaipur Junction (JP) & Durgapura (DPA)', highwayCorridor: 'Delhi-Mumbai Expressway & NH-48 link' },
  { name: 'Chandigarh', slug: 'chandigarh', state: 'Chandigarh & Punjab', region: 'North', tier: 'metro', airportName: 'Shaheed Bhagat Singh International Airport', airportCode: 'IXC', railwayStations: 'Chandigarh Junction (CDG) & Ambala Cantt (UMB)', highwayCorridor: 'NH-5 Himalayan Highway & NH-44 via Jalandhar' },

  // ================= ORIGINAL MAJOR CITIES (PRESERVED SLUGS) =================
  { name: 'Lucknow', slug: 'lucknow', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Chaudhary Charan Singh International Airport', airportCode: 'LKO', railwayStations: 'Lucknow Charbagh (LKO / LJN)', highwayCorridor: 'Agra-Lucknow & Yamuna Expressway via Delhi' },
  { name: 'Surat', slug: 'surat', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Surat International Airport', airportCode: 'STV', railwayStations: 'Surat Railway Station (ST)', highwayCorridor: 'NH-48 Western Corridor' },
  { name: 'Nagpur', slug: 'nagpur', state: 'Maharashtra', region: 'Central', tier: 'major', airportName: 'Dr. Babasaheb Ambedkar International Airport', airportCode: 'NAG', railwayStations: 'Nagpur Junction (NGP)', highwayCorridor: 'NH-44 Zero-Mile North-South Corridor' },
  { name: 'Indore', slug: 'indore', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Devi Ahilyabai Holkar International Airport', airportCode: 'IDR', railwayStations: 'Indore Junction (INDB)', highwayCorridor: 'NH-52 Central India Corridor via Kota & Jaipur' },
  { name: 'Bhopal', slug: 'bhopal', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Raja Bhoj International Airport', airportCode: 'BHO', railwayStations: 'Rani Kamalapati (RKMP) & Bhopal Junction (BPL)', highwayCorridor: 'NH-46 & NH-44 corridor via Jhansi & Delhi' },
  { name: 'Patna', slug: 'patna', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Jay Prakash Narayan International Airport', airportCode: 'PAT', railwayStations: 'Patna Junction (PNBE) & Rajendra Nagar (RJPB)', highwayCorridor: 'NH-19 & Purvanchal-Lucknow Expressway' },
  { name: 'Bhubaneswar', slug: 'bhubaneswar', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Biju Patnaik International Airport', airportCode: 'BBI', railwayStations: 'Bhubaneswar Railway Station (BBS)', highwayCorridor: 'NH-16 Eastern Coastal Corridor' },
  { name: 'Guwahati', slug: 'guwahati', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Lokpriya Gopinath Bordoloi International Airport', airportCode: 'GAU', railwayStations: 'Guwahati (GHY) & Kamakhya Junction (KYQ)', highwayCorridor: 'NH-27 East-West Highway Corridor' },
  { name: 'Kochi', slug: 'kochi', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Cochin International Airport', airportCode: 'COK', railwayStations: 'Ernakulam Junction (ERS) & Ernakulam Town (ERN)', highwayCorridor: 'NH-66 & NH-544 Southern Corridor' },
  { name: 'Thiruvananthapuram', slug: 'thiruvananthapuram', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Thiruvananthapuram International Airport', airportCode: 'TRV', railwayStations: 'Thiruvananthapuram Central (TVC)', highwayCorridor: 'NH-66 coastal corridor' },
  { name: 'Coimbatore', slug: 'coimbatore', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Coimbatore International Airport', airportCode: 'CJB', railwayStations: 'Coimbatore Junction (CBE)', highwayCorridor: 'NH-544 & NH-44 corridor' },
  { name: 'Visakhapatnam', slug: 'visakhapatnam', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Visakhapatnam International Airport', airportCode: 'VTZ', railwayStations: 'Visakhapatnam Junction (VSKP)', highwayCorridor: 'NH-16 East Coast Corridor' },
  { name: 'Vadodara', slug: 'vadodara', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Vadodara Airport', airportCode: 'BDQ', railwayStations: 'Vadodara Junction (BRC)', highwayCorridor: 'Delhi-Mumbai Expressway & NH-48' },
  { name: 'Rajkot', slug: 'rajkot', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Rajkot International Airport', airportCode: 'HSR', railwayStations: 'Rajkot Junction (RJT)', highwayCorridor: 'NH-27 Saurashtra-North Link' },
  { name: 'Amritsar', slug: 'amritsar', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Sri Guru Ram Dass Jee International Airport', airportCode: 'ATQ', railwayStations: 'Amritsar Junction (ASR)', highwayCorridor: 'NH-54 & NH-44 Pathankot-Jammu Expressway' },
  { name: 'Ludhiana', slug: 'ludhiana', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Chandigarh / Sahnewal Airport', airportCode: 'LUH', railwayStations: 'Ludhiana Junction (LDH)', highwayCorridor: 'NH-44 Grand Trunk Road' },
  { name: 'Jalandhar', slug: 'jalandhar', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Adampur / Sri Guru Ram Dass Jee Airport', airportCode: 'AIP', railwayStations: 'Jalandhar City (JUC) & Jalandhar Cantt (JRC)', highwayCorridor: 'NH-44 Direct Jammu-Pathankot Corridor' },
  { name: 'Dehradun', slug: 'dehradun', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Jolly Grant Airport', airportCode: 'DED', railwayStations: 'Dehradun Terminal (DDN) & Haridwar (HW)', highwayCorridor: 'Delhi-Dehradun Expressway & NH-7' },
  { name: 'Varanasi', slug: 'varanasi', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Lal Bahadur Shastri International Airport', airportCode: 'VNS', railwayStations: 'Varanasi Junction (BSB) & Banaras (BSBS)', highwayCorridor: 'NH-19 & Purvanchal Expressway' },
  { name: 'Kanpur', slug: 'kanpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Kanpur Airport / Lucknow Airport', airportCode: 'KNU', railwayStations: 'Kanpur Central (CNB)', highwayCorridor: 'NH-19 & Agra-Lucknow Expressway' },
  { name: 'Agra', slug: 'agra', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Agra Airport / IGI Delhi', airportCode: 'AGR', railwayStations: 'Agra Cantt (AGC) & Raja Ki Mandi (RKM)', highwayCorridor: 'Yamuna Expressway & NH-44' },
  { name: 'Ranchi', slug: 'ranchi', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Birsa Munda Airport', airportCode: 'IXR', railwayStations: 'Ranchi Junction (RNC) & Hatia (HTE)', highwayCorridor: 'NH-19 & Ranchi-Varanasi Corridor' },
  { name: 'Raipur', slug: 'raipur', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Swami Vivekananda Airport', airportCode: 'RPR', railwayStations: 'Raipur Junction (R)', highwayCorridor: 'NH-53 & NH-30 Central Corridor' },
  { name: 'Udaipur', slug: 'udaipur', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Maharana Pratap Airport', airportCode: 'UDR', railwayStations: 'Udaipur City (UDZ)', highwayCorridor: 'NH-48 & NH-58 corridor' },
  { name: 'Jodhpur', slug: 'jodhpur', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Jodhpur Airport', airportCode: 'JDH', railwayStations: 'Jodhpur Junction (JU)', highwayCorridor: 'NH-62 & Amritsar-Jamnagar Expressway' },
  { name: 'Siliguri', slug: 'siliguri', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Bagdogra International Airport', airportCode: 'IXB', railwayStations: 'New Jalpaiguri Junction (NJP) & Siliguri Junction (SGUJ)', highwayCorridor: 'NH-27 East-West Corridor' },
  { name: 'Gurugram', slug: 'gurugram', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'Gurgaon (GGN) & New Delhi (NDLS)', highwayCorridor: 'Dwarka Expressway, NH-48 & NH-44 North Corridor' },
  { name: 'Noida', slug: 'noida', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport / Noida Intl', airportCode: 'DEL', railwayStations: 'Anand Vihar Terminal (ANVT) & Ghaziabad (GZB)', highwayCorridor: 'Yamuna Expressway, Eastern Peripheral & NH-44' },
  { name: 'Meerut', slug: 'meerut', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport / Hindon', airportCode: 'DEL', railwayStations: 'Meerut City Junction (MTC) & Meerut Cantt (MUT)', highwayCorridor: 'Delhi-Meerut Expressway & NH-334' },
  { name: 'Prayagraj', slug: 'prayagraj', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Prayagraj Airport', airportCode: 'IXD', railwayStations: 'Prayagraj Junction (PRYJ) & Subedarganj (SFG)', highwayCorridor: 'NH-19 Grand Trunk & Ganga Expressway' },
  { name: 'Gorakhpur', slug: 'gorakhpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Mahayogi Gorakhnath Airport', airportCode: 'GOP', railwayStations: 'Gorakhpur Junction (GKP)', highwayCorridor: 'NH-27 & Purvanchal Link Expressway' },
  { name: 'Jammu', slug: 'jammu', state: 'Jammu & Kashmir', region: 'North', tier: 'major', airportName: 'Jammu Civil Enclave Airport', airportCode: 'IXJ', railwayStations: 'Jammu Tawi (JAT) & Shri Mata Vaishno Devi Katra (SVDK)', highwayCorridor: 'NH-44 Jammu-Srinagar National Highway' },
  { name: 'Haridwar', slug: 'haridwar', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Jolly Grant Airport Dehradun', airportCode: 'DED', railwayStations: 'Haridwar Junction (HW) & Yog Nagari Rishikesh (YNRK)', highwayCorridor: 'NH-334 & Delhi-Haridwar-Dehradun Expressway' },
  { name: 'Kota', slug: 'kota', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Jaipur International Airport', airportCode: 'JAI', railwayStations: 'Kota Junction (KOTA)', highwayCorridor: 'Delhi-Mumbai Expressway & NH-52' },
  { name: 'Ajmer', slug: 'ajmer', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Kishangarh Airport', airportCode: 'KQH', railwayStations: 'Ajmer Junction (AII)', highwayCorridor: 'NH-48 & NH-58 Corridor' },
  { name: 'Thane', slug: 'thane', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Chhatrapati Shivaji Maharaj International Airport', airportCode: 'BOM', railwayStations: 'Thane Junction (TNA) & Kalyan Junction (KYN)', highwayCorridor: 'Eastern Express Highway & Samruddhi Mahamarg' },
  { name: 'Nashik', slug: 'nashik', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Ozar Nashik Airport', airportCode: 'ISK', railwayStations: 'Nashik Road (NK)', highwayCorridor: 'NH-60 & Mumbai-Nagpur Samruddhi Expressway' },
  { name: 'Aurangabad', slug: 'aurangabad', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Chhatrapati Sambhajinagar Airport', airportCode: 'IXU', railwayStations: 'Aurangabad Railway Station (AWB)', highwayCorridor: 'Samruddhi Mahamarg & NH-52' },
  { name: 'Kolhapur', slug: 'kolhapur', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Kolhapur Airport', airportCode: 'KLH', railwayStations: 'CSMT Kolhapur (KOP)', highwayCorridor: 'NH-48 Pune-Bengaluru Highway' },
  { name: 'Goa', slug: 'goa', state: 'Goa', region: 'West', tier: 'major', airportName: 'Manohar International (GOX) & Dabolim (GOI)', airportCode: 'GOI', railwayStations: 'Madgaon Junction (MAO), Thivim (THVM) & Vasco (VSG)', highwayCorridor: 'NH-66 Konkan Coastal Highway' },
  { name: 'Gwalior', slug: 'gwalior', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Rajmata Vijaya Raje Scindia Airport', airportCode: 'GWL', railwayStations: 'Gwalior Junction (GWL)', highwayCorridor: 'NH-44 Agra-Gwalior North-South Corridor' },
  { name: 'Jabalpur', slug: 'jabalpur', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Dumna Jabalpur Airport', airportCode: 'JLR', railwayStations: 'Jabalpur Junction (JBP) & Madan Mahal (MML)', highwayCorridor: 'NH-30 & NH-45 Central India Corridor' },
  { name: 'Ujjain', slug: 'ujjain', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Devi Ahilyabai Holkar International Airport', airportCode: 'IDR', railwayStations: 'Ujjain Junction (UJN)', highwayCorridor: 'NH-52 & Delhi-Mumbai Corridor' },
  { name: 'Bilaspur', slug: 'bilaspur', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Bilasa Devi Kevat Airport / Raipur', airportCode: 'PAB', railwayStations: 'Bilaspur Junction (BSP)', highwayCorridor: 'NH-130 & NH-49 Central Corridor' },
  { name: 'Jamshedpur', slug: 'jamshedpur', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Birsa Munda Airport Ranchi / Sonari', airportCode: 'IXW', railwayStations: 'Tatanagar Junction (TATA)', highwayCorridor: 'NH-18 & NH-33 Eastern Corridor' },
  { name: 'Dhanbad', slug: 'dhanbad', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Kazi Nazrul Islam / Birsa Munda Airport', airportCode: 'RDP', railwayStations: 'Dhanbad Junction (DHN)', highwayCorridor: 'NH-19 Grand Trunk Road' },
  { name: 'Asansol', slug: 'asansol', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kazi Nazrul Islam Airport Andal', airportCode: 'RDP', railwayStations: 'Asansol Junction (ASN) & Durgapur (DGR)', highwayCorridor: 'NH-19 Grand Trunk Corridor' },
  { name: 'Cuttack', slug: 'cuttack', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Biju Patnaik International Airport Bhubaneswar', airportCode: 'BBI', railwayStations: 'Cuttack Junction (CTC)', highwayCorridor: 'NH-16 Golden Quadrilateral East Coast' },
  { name: 'Madurai', slug: 'madurai', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Madurai International Airport', airportCode: 'IXM', railwayStations: 'Madurai Junction (MDU)', highwayCorridor: 'NH-44 Kanyakumari-Kashmir Corridor' },
  { name: 'Tiruchirappalli', slug: 'tiruchirappalli', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Tiruchirappalli International Airport', airportCode: 'TRZ', railwayStations: 'Tiruchirappalli Junction (TPJ)', highwayCorridor: 'NH-38 & NH-83 Southern Network' },
  { name: 'Mysuru', slug: 'mysuru', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Mysore Airport / Kempegowda Intl BLR', airportCode: 'MYQ', railwayStations: 'Mysuru Junction (MYS)', highwayCorridor: 'Bengaluru-Mysuru Expressway (NH-275)' },
  { name: 'Mangaluru', slug: 'mangaluru', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Mangaluru International Airport', airportCode: 'IXE', railwayStations: 'Mangaluru Central (MAQ) & Junction (MAJN)', highwayCorridor: 'NH-66 & NH-75 Coastal Corridor' },
  { name: 'Vijayawada', slug: 'vijayawada', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Vijayawada International Airport', airportCode: 'VGA', railwayStations: 'Vijayawada Junction (BZA)', highwayCorridor: 'NH-16 & NH-65 East Coast Corridor' },
  { name: 'Tirupati', slug: 'tirupati', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Tirupati International Airport', airportCode: 'TIR', railwayStations: 'Tirupati Main (TPTY) & Renigunta (RU)', highwayCorridor: 'NH-71 & NH-140 Southern Pilgrim Corridor' },
  { name: 'Kozhikode', slug: 'kozhikode', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Calicut International Airport', airportCode: 'CCJ', railwayStations: 'Kozhikode Railway Station (CLT)', highwayCorridor: 'NH-66 Malabar Coastal Highway' },
  { name: 'Silchar', slug: 'silchar', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Silchar Airport', airportCode: 'IXS', railwayStations: 'Silchar Railway Station (SCL)', highwayCorridor: 'NH-27 Barak Valley East-West Corridor' },
  { name: 'Imphal', slug: 'imphal', state: 'Manipur', region: 'North-East', tier: 'major', airportName: 'Bir Tikendrajit International Airport', airportCode: 'IMF', railwayStations: 'Guwahati (GHY) / Dimapur (DMV) Railhead', highwayCorridor: 'NH-2 & NH-37 North-East Corridor' },
  { name: 'Agartala', slug: 'agartala', state: 'Tripura', region: 'North-East', tier: 'major', airportName: 'Maharaja Bir Bikram Airport', airportCode: 'IXA', railwayStations: 'Agartala Railway Station (AGTL)', highwayCorridor: 'NH-8 North-East Corridor via Guwahati' },
  { name: 'Shillong', slug: 'shillong', state: 'Meghalaya', region: 'North-East', tier: 'major', airportName: 'Shillong Umroi (SHL) / Guwahati (GAU)', airportCode: 'SHL', railwayStations: 'Guwahati Junction (GHY)', highwayCorridor: 'NH-6 & NH-27 Khasi Hills Corridor' },

  // ================= ADDITIONAL PAN-INDIA CITIES (ALL STATES & UTs) =================
  // Uttar Pradesh
  { name: 'Ghaziabad', slug: 'ghaziabad', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Hindon Airport / IGI Delhi', airportCode: 'DEL', railwayStations: 'Ghaziabad Junction (GZB)', highwayCorridor: 'NH-9 & Delhi-Meerut Expressway' },
  { name: 'Greater Noida', slug: 'greater-noida', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Noida International / IGI Delhi', airportCode: 'DEL', railwayStations: 'Dadri (DER) & Boraki', highwayCorridor: 'Yamuna Expressway & Eastern Peripheral' },
  { name: 'Bareilly', slug: 'bareilly', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Bareilly Airport', airportCode: 'BEK', railwayStations: 'Bareilly Junction (BE)', highwayCorridor: 'NH-24 & NH-530 corridor' },
  { name: 'Aligarh', slug: 'aligarh', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Aligarh / IGI Delhi Airport', airportCode: 'DEL', railwayStations: 'Aligarh Junction (ALJN)', highwayCorridor: 'NH-34 & Yamuna Expressway link' },
  { name: 'Moradabad', slug: 'moradabad', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Moradabad / Pantnagar Airport', airportCode: 'MZS', railwayStations: 'Moradabad Junction (MB)', highwayCorridor: 'NH-9 Delhi-Bareilly Corridor' },
  { name: 'Saharanpur', slug: 'saharanpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Jolly Grant Dehradun / Chandigarh', airportCode: 'DED', railwayStations: 'Saharanpur Junction (SRE)', highwayCorridor: 'Delhi-Dehradun Expressway & NH-344' },
  { name: 'Jhansi', slug: 'jhansi', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Gwalior / Khajuraho Airport', airportCode: 'GWL', railwayStations: 'Virangana Lakshmibai Jhansi (VGLJ)', highwayCorridor: 'NH-44 & Bundelkhand Expressway' },
  { name: 'Mathura', slug: 'mathura', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Agra / IGI Delhi Airport', airportCode: 'AGR', railwayStations: 'Mathura Junction (MTJ)', highwayCorridor: 'Yamuna Expressway & NH-19' },
  { name: 'Ayodhya', slug: 'ayodhya', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Maharishi Valmiki International Airport', airportCode: 'AYJ', railwayStations: 'Ayodhya Dham (AY) & Ayodhya Cantt (AYC)', highwayCorridor: 'NH-27 & Purvanchal Expressway link' },
  { name: 'Firozabad', slug: 'firozabad', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Agra Airport', airportCode: 'AGR', railwayStations: 'Firozabad (FZD) & Tundla Junction (TDL)', highwayCorridor: 'NH-19 & Agra-Lucknow Expressway' },
  { name: 'Muzaffarnagar', slug: 'muzaffarnagar', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'IGI Delhi / Dehradun Airport', airportCode: 'DEL', railwayStations: 'Muzaffarnagar (MOZ)', highwayCorridor: 'NH-334 & NH-58 corridor' },
  { name: 'Rampur', slug: 'rampur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Pantnagar / Bareilly Airport', airportCode: 'PGH', railwayStations: 'Rampur Junction (RMU)', highwayCorridor: 'NH-9 & NH-530 corridor' },
  { name: 'Shahjahanpur', slug: 'shahjahanpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Bareilly / Lucknow Airport', airportCode: 'BEK', railwayStations: 'Shahjahanpur Junction (SPN)', highwayCorridor: 'NH-24 & Ganga Expressway' },
  { name: 'Farrukhabad', slug: 'farrukhabad', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Kanpur / Lucknow Airport', airportCode: 'KNU', railwayStations: 'Farrukhabad Junction (FBD)', highwayCorridor: 'NH-34 corridor' },
  { name: 'Etawah', slug: 'etawah', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Agra / Kanpur Airport', airportCode: 'AGR', railwayStations: 'Etawah Junction (ETW)', highwayCorridor: 'Agra-Lucknow Expressway & NH-19' },
  { name: 'Mirzapur', slug: 'mirzapur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Varanasi Airport', airportCode: 'VNS', railwayStations: 'Mirzapur (MZP)', highwayCorridor: 'NH-35 & NH-19 corridor' },
  { name: 'Sitapur', slug: 'sitapur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Chaudhary Charan Singh Intl Lucknow', airportCode: 'LKO', railwayStations: 'Sitapur Junction (STP)', highwayCorridor: 'NH-24 Lucknow-Bareilly link' },
  { name: 'Bahraich', slug: 'bahraich', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Lucknow / Shravasti Airport', airportCode: 'LKO', railwayStations: 'Bahraich (BRK)', highwayCorridor: 'NH-927 Terai Corridor' },
  { name: 'Gonda', slug: 'gonda', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Ayodhya International Airport', airportCode: 'AYJ', railwayStations: 'Gonda Junction (GD)', highwayCorridor: 'NH-330 corridor' },
  { name: 'Basti', slug: 'basti', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Gorakhpur / Ayodhya Airport', airportCode: 'GOP', railwayStations: 'Basti (BST)', highwayCorridor: 'NH-27 East-West Corridor' },
  { name: 'Azamgarh', slug: 'azamgarh', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Azamgarh / Varanasi Airport', airportCode: 'AZH', railwayStations: 'Azamgarh (AMH)', highwayCorridor: 'Purvanchal Expressway & NH-28' },
  { name: 'Deoria', slug: 'deoria', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Gorakhpur Airport', airportCode: 'GOP', railwayStations: 'Deoria Sadar (DEOS)', highwayCorridor: 'NH-727A corridor' },
  { name: 'Jaunpur', slug: 'jaunpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Varanasi Airport', airportCode: 'VNS', railwayStations: 'Jaunpur Junction (JNU)', highwayCorridor: 'NH-31 & Purvanchal Expressway' },
  { name: 'Sultanpur', slug: 'sultanpur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Ayodhya / Lucknow Airport', airportCode: 'AYJ', railwayStations: 'Sultanpur Junction (SLN)', highwayCorridor: 'Purvanchal Expressway & NH-330' },
  { name: 'Rae Bareli', slug: 'rae-bareli', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Lucknow Airport', airportCode: 'LKO', railwayStations: 'Rae Bareli Junction (RBL)', highwayCorridor: 'NH-30 Lucknow-Prayagraj Highway' },
  { name: 'Unnao', slug: 'unnao', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Kanpur / Lucknow Airport', airportCode: 'KNU', railwayStations: 'Unnao Junction (ON)', highwayCorridor: 'NH-27 & Agra-Lucknow Expressway' },
  { name: 'Hapur', slug: 'hapur', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'IGI Delhi / Hindon Airport', airportCode: 'DEL', railwayStations: 'Hapur Junction (HPU)', highwayCorridor: 'NH-9 Delhi-Moradabad Highway' },
  { name: 'Bulandshahr', slug: 'bulandshahr', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'IGI Delhi / Noida Intl Airport', airportCode: 'DEL', railwayStations: 'Khurja Junction (KRJ)', highwayCorridor: 'NH-34 corridor' },
  { name: 'Lakhimpur Kheri', slug: 'lakhimpur-kheri', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Lucknow Airport', airportCode: 'LKO', railwayStations: 'Lakhimpur (LMP)', highwayCorridor: 'NH-730 Terai Corridor' },
  { name: 'Bijnor', slug: 'bijnor', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Dehradun / Delhi Airport', airportCode: 'DED', railwayStations: 'Najibabad Junction (NBD)', highwayCorridor: 'NH-34 corridor' },
  { name: 'Pilibhit', slug: 'pilibhit', state: 'Uttar Pradesh', region: 'North', tier: 'major', airportName: 'Bareilly / Pantnagar Airport', airportCode: 'BEK', railwayStations: 'Pilibhit Junction (PBE)', highwayCorridor: 'NH-730 corridor' },

  // Uttarakhand
  { name: 'Rishikesh', slug: 'rishikesh', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Jolly Grant Airport Dehradun', airportCode: 'DED', railwayStations: 'Yog Nagari Rishikesh (YNRK)', highwayCorridor: 'NH-7 Himalayan Pilgrimage Route' },
  { name: 'Haldwani', slug: 'haldwani', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Pantnagar Airport', airportCode: 'PGH', railwayStations: 'Haldwani (HDW) & Kathgodam (KGM)', highwayCorridor: 'NH-109 Kumaon Gateway' },
  { name: 'Roorkee', slug: 'roorkee', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Jolly Grant Airport Dehradun', airportCode: 'DED', railwayStations: 'Roorkee (RK)', highwayCorridor: 'NH-334 & Delhi-Haridwar Highway' },
  { name: 'Rudrapur', slug: 'rudrapur', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Pantnagar Airport', airportCode: 'PGH', railwayStations: 'Rudrapur City (RUPC)', highwayCorridor: 'NH-9 & NH-109 corridor' },
  { name: 'Kashipur', slug: 'kashipur', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Pantnagar Airport', airportCode: 'PGH', railwayStations: 'Kashipur Junction (KPV)', highwayCorridor: 'NH-734 corridor' },
  { name: 'Nainital', slug: 'nainital', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Pantnagar Airport', airportCode: 'PGH', railwayStations: 'Kathgodam (KGM)', highwayCorridor: 'NH-109 Kumaon Hills Route' },
  { name: 'Mussoorie', slug: 'mussoorie', state: 'Uttarakhand', region: 'North', tier: 'major', airportName: 'Jolly Grant Airport Dehradun', airportCode: 'DED', railwayStations: 'Dehradun Terminal (DDN)', highwayCorridor: 'NH-7 & Dehradun-Mussoorie Highway' },

  // Punjab
  { name: 'Patiala', slug: 'patiala', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Patiala (PTA) & Rajpura Junction (RPJ)', highwayCorridor: 'NH-7 & NH-44 corridor' },
  { name: 'Bathinda', slug: 'bathinda', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Bathinda Airport', airportCode: 'BUP', railwayStations: 'Bathinda Junction (BTI)', highwayCorridor: 'Amritsar-Jamnagar Expressway & NH-54' },
  { name: 'Mohali', slug: 'mohali', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Shaheed Bhagat Singh International Airport', airportCode: 'IXC', railwayStations: 'SAS Nagar Mohali (SASN) & Chandigarh (CDG)', highwayCorridor: 'NH-5 & NH-205A corridor' },
  { name: 'Pathankot', slug: 'pathankot', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Pathankot / Jammu Airport', airportCode: 'IXP', railwayStations: 'Pathankot Cantt (PTKC) & Pathankot Junction (PTK)', highwayCorridor: 'NH-44 Gateway to J&K & Himachal' },
  { name: 'Hoshiarpur', slug: 'hoshiarpur', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Adampur / Chandigarh Airport', airportCode: 'AIP', railwayStations: 'Hoshiarpur (HSX)', highwayCorridor: 'NH-703A & NH-44 link' },
  { name: 'Moga', slug: 'moga', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Amritsar / Chandigarh Airport', airportCode: 'ATQ', railwayStations: 'Moga (MOGA)', highwayCorridor: 'NH-5 & NH-703 corridor' },
  { name: 'Firozpur', slug: 'firozpur', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Amritsar Airport', airportCode: 'ATQ', railwayStations: 'Firozpur Cantt (FZR)', highwayCorridor: 'NH-54 corridor' },
  { name: 'Phagwara', slug: 'phagwara', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Adampur Airport', airportCode: 'AIP', railwayStations: 'Phagwara Junction (PGW)', highwayCorridor: 'NH-44 Grand Trunk Road' },
  { name: 'Batala', slug: 'batala', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Amritsar International Airport', airportCode: 'ATQ', railwayStations: 'Batala Junction (BAT)', highwayCorridor: 'NH-54 Amritsar-Pathankot Road' },
  { name: 'Sangrur', slug: 'sangrur', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Chandigarh / Bathinda Airport', airportCode: 'IXC', railwayStations: 'Sangrur (SAG)', highwayCorridor: 'NH-7 corridor' },
  { name: 'Khanna', slug: 'khanna', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Khanna (KNN)', highwayCorridor: 'NH-44 Grand Trunk Road' },
  { name: 'Zirakpur', slug: 'zirakpur', state: 'Punjab', region: 'North', tier: 'major', airportName: 'Shaheed Bhagat Singh Intl Chandigarh', airportCode: 'IXC', railwayStations: 'Chandigarh Junction (CDG)', highwayCorridor: 'NH-5 & Ambala-Chandigarh Expressway' },

  // Haryana
  { name: 'Faridabad', slug: 'faridabad', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'Faridabad (FDB) & Ballabgarh (BVH)', highwayCorridor: 'NH-19 & Delhi-Mumbai Expressway link' },
  { name: 'Panipat', slug: 'panipat', state: 'Haryana', region: 'North', tier: 'major', airportName: 'IGI Delhi / Chandigarh Airport', airportCode: 'DEL', railwayStations: 'Panipat Junction (PNP)', highwayCorridor: 'NH-44 Grand Trunk Expressway' },
  { name: 'Karnal', slug: 'karnal', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Chandigarh / IGI Delhi Airport', airportCode: 'IXC', railwayStations: 'Karnal (KUN)', highwayCorridor: 'NH-44 North Expressway' },
  { name: 'Ambala', slug: 'ambala', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Ambala Cantt Junction (UMB)', highwayCorridor: 'NH-44 & NH-152D Trans-Haryana Expressway' },
  { name: 'Rohtak', slug: 'rohtak', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'Rohtak Junction (ROK)', highwayCorridor: 'NH-9 & KMP Expressway' },
  { name: 'Hisar', slug: 'hisar', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Hisar Airport / IGI Delhi', airportCode: 'HSS', railwayStations: 'Hisar Junction (HSR)', highwayCorridor: 'NH-9 & NH-52 corridor' },
  { name: 'Sonipat', slug: 'sonipat', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'Sonipat (SNP)', highwayCorridor: 'NH-44 & Eastern Peripheral Expressway' },
  { name: 'Panchkula', slug: 'panchkula', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Chandigarh (CDG) & Kalka (KLK)', highwayCorridor: 'NH-5 Himalayan Expressway' },
  { name: 'Yamunanagar', slug: 'yamunanagar', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Chandigarh / Dehradun Airport', airportCode: 'IXC', railwayStations: 'Yamunanagar Jagadhri (YJUD)', highwayCorridor: 'NH-344 corridor' },
  { name: 'Kurukshetra', slug: 'kurukshetra', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Kurukshetra Junction (KKDE)', highwayCorridor: 'NH-44 Grand Trunk Corridor' },
  { name: 'Sirsa', slug: 'sirsa', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Hisar / Bathinda Airport', airportCode: 'BUP', railwayStations: 'Sirsa (SSA)', highwayCorridor: 'NH-9 corridor' },
  { name: 'Rewari', slug: 'rewari', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Indira Gandhi International Airport', airportCode: 'DEL', railwayStations: 'Rewari Junction (RE)', highwayCorridor: 'NH-48 Delhi-Jaipur Highway' },
  { name: 'Bhiwani', slug: 'bhiwani', state: 'Haryana', region: 'North', tier: 'major', airportName: 'Hisar / IGI Delhi Airport', airportCode: 'DEL', railwayStations: 'Bhiwani Junction (BNW)', highwayCorridor: 'NH-148B & NH-709 corridor' },

  // Jammu & Kashmir, Ladakh & Himachal Pradesh
  { name: 'Srinagar', slug: 'srinagar', state: 'Jammu & Kashmir', region: 'North', tier: 'major', airportName: 'Sheikh ul-Alam International Airport', airportCode: 'SXR', railwayStations: 'Srinagar / Budgam Railway Station (SINA)', highwayCorridor: 'NH-44 Srinagar-Jammu Expressway' },
  { name: 'Katra', slug: 'katra', state: 'Jammu & Kashmir', region: 'North', tier: 'major', airportName: 'Jammu Airport', airportCode: 'IXJ', railwayStations: 'Shri Mata Vaishno Devi Katra (SVDK)', highwayCorridor: 'NH-44 & Delhi-Amritsar-Katra Expressway' },
  { name: 'Anantnag', slug: 'anantnag', state: 'Jammu & Kashmir', region: 'North', tier: 'major', airportName: 'Srinagar International Airport', airportCode: 'SXR', railwayStations: 'Anantnag (ANT)', highwayCorridor: 'NH-44 Kashmir Valley Highway' },
  { name: 'Leh', slug: 'leh', state: 'Ladakh', region: 'North', tier: 'major', airportName: 'Kushok Bakula Rimpochee Airport', airportCode: 'IXL', railwayStations: 'Jammu Tawi (JAT) / Chandigarh (CDG)', highwayCorridor: 'NH-1 Srinagar-Leh & Manali-Leh Highway' },
  { name: 'Shimla', slug: 'shimla', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Shimla Jubbarhatti / Chandigarh Airport', airportCode: 'SLV', railwayStations: 'Shimla (SML) & Kalka (KLK)', highwayCorridor: 'NH-5 Himalayan Expressway' },
  { name: 'Manali', slug: 'manali', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Bhuntar Kullu-Manali Airport', airportCode: 'KUU', railwayStations: 'Chandigarh Junction (CDG)', highwayCorridor: 'NH-3 Kullu-Manali Four-Lane Highway' },
  { name: 'Dharamshala', slug: 'dharamshala', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Kangra Gaggal Airport', airportCode: 'DHM', railwayStations: 'Pathankot Cantt (PTKC)', highwayCorridor: 'NH-154 & NH-503 Kangra Corridor' },
  { name: 'Solan', slug: 'solan', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Chandigarh / Shimla Airport', airportCode: 'IXC', railwayStations: 'Solan (SOL) & Kalka (KLK)', highwayCorridor: 'NH-5 Himalayan Expressway' },
  { name: 'Mandi', slug: 'mandi', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Bhuntar Kullu Airport', airportCode: 'KUU', railwayStations: 'Chandigarh (CDG) / Kiratpur Sahib', highwayCorridor: 'NH-3 Chandigarh-Manali Highway' },
  { name: 'Kullu', slug: 'kullu', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Bhuntar Kullu-Manali Airport', airportCode: 'KUU', railwayStations: 'Chandigarh Junction (CDG)', highwayCorridor: 'NH-3 Kullu Valley Highway' },
  { name: 'Hamirpur HP', slug: 'hamirpur-himachal', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Kangra Gaggal Airport', airportCode: 'DHM', railwayStations: 'Una Himachal (UHL)', highwayCorridor: 'NH-3 & NH-103 corridor' },
  { name: 'Baddi', slug: 'baddi', state: 'Himachal Pradesh', region: 'North', tier: 'major', airportName: 'Chandigarh International Airport', airportCode: 'IXC', railwayStations: 'Chandigarh (CDG) & Kalka (KLK)', highwayCorridor: 'NH-105 Industrial Corridor' },

  // Rajasthan
  { name: 'Bikaner', slug: 'bikaner', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Nal Bikaner Airport', airportCode: 'BKB', railwayStations: 'Bikaner Junction (BKN)', highwayCorridor: 'Amritsar-Jamnagar Expressway & NH-11' },
  { name: 'Alwar', slug: 'alwar', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Jaipur / IGI Delhi Airport', airportCode: 'JAI', railwayStations: 'Alwar Junction (AWR)', highwayCorridor: 'Delhi-Mumbai Expressway & NH-48' },
  { name: 'Bhilwara', slug: 'bhilwara', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Udaipur / Kishangarh Airport', airportCode: 'UDR', railwayStations: 'Bhilwara (BHL)', highwayCorridor: 'NH-48 Golden Quadrilateral' },
  { name: 'Sikar', slug: 'sikar', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Jaipur International Airport', airportCode: 'JAI', railwayStations: 'Sikar Junction (SIKR)', highwayCorridor: 'NH-52 Shekhawati Corridor' },
  { name: 'Sri Ganganagar', slug: 'sri-ganganagar', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Bathinda / Bikaner Airport', airportCode: 'BUP', railwayStations: 'Sri Ganganagar (SGNR)', highwayCorridor: 'NH-62 & NH-54 corridor' },
  { name: 'Bharatpur', slug: 'bharatpur', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Agra / Jaipur Airport', airportCode: 'AGR', railwayStations: 'Bharatpur Junction (BTE)', highwayCorridor: 'NH-21 Agra-Jaipur Highway' },
  { name: 'Pali', slug: 'pali', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Jodhpur Airport', airportCode: 'JDH', railwayStations: 'Pali Marwar (PMY)', highwayCorridor: 'NH-62 & NH-162 corridor' },
  { name: 'Jaisalmer', slug: 'jaisalmer', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Jaisalmer Airport', airportCode: 'JSA', railwayStations: 'Jaisalmer (JSM)', highwayCorridor: 'NH-11 & NH-125 Desert Corridor' },
  { name: 'Pushkar', slug: 'pushkar', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Kishangarh Airport', airportCode: 'KQH', railwayStations: 'Ajmer Junction (AII)', highwayCorridor: 'NH-48 & NH-58 link' },
  { name: 'Chittorgarh', slug: 'chittorgarh', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Udaipur Maharana Pratap Airport', airportCode: 'UDR', railwayStations: 'Chittorgarh Junction (COR)', highwayCorridor: 'NH-48 & NH-56 corridor' },
  { name: 'Jhunjhunu', slug: 'jhunjhunu', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Jaipur International Airport', airportCode: 'JAI', railwayStations: 'Jhunjhunu (JJN)', highwayCorridor: 'NH-11 & Shekhawati Route' },
  { name: 'Mount Abu', slug: 'mount-abu', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Udaipur / Ahmedabad Airport', airportCode: 'UDR', railwayStations: 'Abu Road (ABR)', highwayCorridor: 'NH-27 Aravalli Corridor' },
  { name: 'Barmer', slug: 'barmer', state: 'Rajasthan', region: 'West', tier: 'major', airportName: 'Jodhpur / Uttarlai Airport', airportCode: 'JDH', railwayStations: 'Barmer (BME)', highwayCorridor: 'NH-25 & Amritsar-Jamnagar Expressway' },
  { name: 'Tonk', slug: 'tonk', state: 'Rajasthan', region: 'North', tier: 'major', airportName: 'Jaipur International Airport', airportCode: 'JAI', railwayStations: 'Sawai Madhopur / Jaipur (JP)', highwayCorridor: 'NH-52 Jaipur-Kota Highway' },

  // Maharashtra
  { name: 'Navi Mumbai', slug: 'navi-mumbai', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Navi Mumbai / CSMIA Mumbai Airport', airportCode: 'BOM', railwayStations: 'Panvel Junction (PNVL) & Vashi', highwayCorridor: 'Mumbai-Pune Expressway & Sion-Panvel Highway' },
  { name: 'Pimpri-Chinchwad', slug: 'pimpri-chinchwad', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Pune International Airport', airportCode: 'PNQ', railwayStations: 'Chinchwad (CCH) & Pune Junction (PUNE)', highwayCorridor: 'Mumbai-Pune Expressway & NH-48' },
  { name: 'Kalyan-Dombivli', slug: 'kalyan-dombivli', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'CSMIA Mumbai Airport', airportCode: 'BOM', railwayStations: 'Kalyan Junction (KYN)', highwayCorridor: 'Samruddhi Mahamarg & NH-61' },
  { name: 'Vasai-Virar', slug: 'vasai-virar', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'CSMIA Mumbai Airport', airportCode: 'BOM', railwayStations: 'Vasai Road (BSR) & Virar (VR)', highwayCorridor: 'NH-48 Western Corridor' },
  { name: 'Solapur', slug: 'solapur', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Solapur / Pune Airport', airportCode: 'SSE', railwayStations: 'Solapur Junction (SUR)', highwayCorridor: 'NH-65 & NH-52 corridor' },
  { name: 'Amravati', slug: 'amravati', state: 'Maharashtra', region: 'Central', tier: 'major', airportName: 'Amravati / Nagpur Airport', airportCode: 'NAG', railwayStations: 'Amravati (AMI) & Badnera Junction (BD)', highwayCorridor: 'NH-53 & Samruddhi Expressway link' },
  { name: 'Akola', slug: 'akola', state: 'Maharashtra', region: 'Central', tier: 'major', airportName: 'Nagpur / Chhatrapati Sambhajinagar Airport', airportCode: 'NAG', railwayStations: 'Akola Junction (AK)', highwayCorridor: 'NH-53 & Samruddhi Corridor' },
  { name: 'Jalgaon', slug: 'jalgaon', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Jalgaon Airport', airportCode: 'JLG', railwayStations: 'Jalgaon Junction (JL)', highwayCorridor: 'NH-53 & NH-753 corridor' },
  { name: 'Nanded', slug: 'nanded', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Shri Guru Gobind Singh Ji Nanded Airport', airportCode: 'NDC', railwayStations: 'Hazur Sahib Nanded (NED)', highwayCorridor: 'NH-361 & Samruddhi link' },
  { name: 'Sangli', slug: 'sangli', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Kolhapur / Belagavi Airport', airportCode: 'KLH', railwayStations: 'Sangli (SLI) & Miraj Junction (MRJ)', highwayCorridor: 'NH-48 & NH-166 corridor' },
  { name: 'Satara', slug: 'satara', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Pune International Airport', airportCode: 'PNQ', railwayStations: 'Satara (STR)', highwayCorridor: 'NH-48 Pune-Bengaluru Highway' },
  { name: 'Ahmednagar', slug: 'ahmednagar', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Shirdi / Pune Airport', airportCode: 'SAG', railwayStations: 'Ahilyanagar / Ahmednagar (ANG)', highwayCorridor: 'NH-60 & Samruddhi link' },
  { name: 'Shirdi', slug: 'shirdi', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Shirdi International Airport', airportCode: 'SAG', railwayStations: 'Sainagar Shirdi (SNSI)', highwayCorridor: 'Samruddhi Mahamarg & NH-160' },
  { name: 'Latur', slug: 'latur', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Nanded / Solapur Airport', airportCode: 'NDC', railwayStations: 'Latur (LUR)', highwayCorridor: 'NH-361 corridor' },
  { name: 'Dhule', slug: 'dhule', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Jalgaon / Nashik Airport', airportCode: 'ISK', railwayStations: 'Dhule (DHI) & Chalisgaon (CSN)', highwayCorridor: 'NH-52 & NH-53 junction' },
  { name: 'Chandrapur', slug: 'chandrapur', state: 'Maharashtra', region: 'Central', tier: 'major', airportName: 'Nagpur International Airport', airportCode: 'NAG', railwayStations: 'Chandrapur (CD) & Balharshah (BPQ)', highwayCorridor: 'NH-353D Vidarbha Corridor' },
  { name: 'Ratnagiri', slug: 'ratnagiri', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Sindhudurg / Goa Mopa Airport', airportCode: 'SDW', railwayStations: 'Ratnagiri (RN)', highwayCorridor: 'NH-66 Konkan Coastal Highway' },
  { name: 'Lonavala', slug: 'lonavala', state: 'Maharashtra', region: 'West', tier: 'major', airportName: 'Pune / CSMIA Mumbai Airport', airportCode: 'PNQ', railwayStations: 'Lonavala (LNL)', highwayCorridor: 'Mumbai-Pune Expressway' },
  { name: 'Wardha', slug: 'wardha', state: 'Maharashtra', region: 'Central', tier: 'major', airportName: 'Nagpur International Airport', airportCode: 'NAG', railwayStations: 'Wardha Junction (WR)', highwayCorridor: 'Samruddhi Mahamarg & NH-361' },

  // Gujarat
  { name: 'Bhavnagar', slug: 'bhavnagar', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Bhavnagar Airport', airportCode: 'BHU', railwayStations: 'Bhavnagar Terminus (BVC)', highwayCorridor: 'NH-51 Saurashtra Coastal Highway' },
  { name: 'Jamnagar', slug: 'jamnagar', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Jamnagar Airport', airportCode: 'JGA', railwayStations: 'Jamnagar (JAM)', highwayCorridor: 'Amritsar-Jamnagar Expressway & NH-947' },
  { name: 'Gandhinagar', slug: 'gandhinagar', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Sardar Vallabhbhai Patel Intl Ahmedabad', airportCode: 'AMD', railwayStations: 'Gandhinagar Capital (GNC)', highwayCorridor: 'NH-48 & SG Highway Corridor' },
  { name: 'Junagadh', slug: 'junagadh', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Keshod / Rajkot International Airport', airportCode: 'IXK', railwayStations: 'Junagadh Junction (JND)', highwayCorridor: 'NH-151 Saurashtra Corridor' },
  { name: 'Anand', slug: 'anand', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Vadodara / Ahmedabad Airport', airportCode: 'BDQ', railwayStations: 'Anand Junction (ANND)', highwayCorridor: 'NE-1 Ahmedabad-Vadodara Expressway' },
  { name: 'Navsari', slug: 'navsari', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Surat International Airport', airportCode: 'STV', railwayStations: 'Navsari (NVS)', highwayCorridor: 'NH-48 Western Corridor' },
  { name: 'Vapi', slug: 'vapi', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Surat / CSMIA Mumbai Airport', airportCode: 'STV', railwayStations: 'Vapi (VAPI)', highwayCorridor: 'NH-48 & Delhi-Mumbai Expressway' },
  { name: 'Bharuch', slug: 'bharuch', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Vadodara / Surat Airport', airportCode: 'BDQ', railwayStations: 'Bharuch Junction (BH)', highwayCorridor: 'NH-48 & NE-4 Expressway' },
  { name: 'Bhuj', slug: 'bhuj', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Bhuj Airport', airportCode: 'BHJ', railwayStations: 'Bhuj (BHUJ)', highwayCorridor: 'NH-41 & Kutch Corridor' },
  { name: 'Gandhidham', slug: 'gandhidham', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Kandla Airport', airportCode: 'IXY', railwayStations: 'Gandhidham Junction (GIMB)', highwayCorridor: 'NH-41 & NH-27 corridor' },
  { name: 'Mehsana', slug: 'mehsana', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Ahmedabad International Airport', airportCode: 'AMD', railwayStations: 'Mehsana Junction (MSH)', highwayCorridor: 'SH-41 & NH-48 North Gujarat link' },
  { name: 'Morbi', slug: 'morbi', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Rajkot International Airport', airportCode: 'HSR', railwayStations: 'Morbi (MVI) & Wankaner Junction (WKR)', highwayCorridor: 'NH-27 Saurashtra Highway' },
  { name: 'Porbandar', slug: 'porbandar', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Porbandar Airport', airportCode: 'PBD', railwayStations: 'Porbandar (PBR)', highwayCorridor: 'NH-27 Western Terminus Corridor' },
  { name: 'Dwarka', slug: 'dwarka', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Jamnagar / Porbandar Airport', airportCode: 'JGA', railwayStations: 'Dwarka (DWK)', highwayCorridor: 'NH-51 Saurashtra Pilgrim Highway' },
  { name: 'Valsad', slug: 'valsad', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Surat International Airport', airportCode: 'STV', railwayStations: 'Valsad (BL)', highwayCorridor: 'NH-48 Mumbai-Ahmedabad Corridor' },
  { name: 'Nadiad', slug: 'nadiad', state: 'Gujarat', region: 'West', tier: 'major', airportName: 'Ahmedabad International Airport', airportCode: 'AMD', railwayStations: 'Nadiad Junction (ND)', highwayCorridor: 'NE-1 Expressway & NH-48' },

  // Madhya Pradesh
  { name: 'Sagar', slug: 'sagar', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Bhopal / Jabalpur Airport', airportCode: 'BHO', railwayStations: 'Saugor (SGO)', highwayCorridor: 'NH-44 & NH-146 corridor' },
  { name: 'Satna', slug: 'satna', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Rewa / Khajuraho Airport', airportCode: 'HJR', railwayStations: 'Satna Junction (STA)', highwayCorridor: 'NH-30 & NH-39 corridor' },
  { name: 'Rewa', slug: 'rewa', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Rewa / Prayagraj Airport', airportCode: 'IXD', railwayStations: 'Rewa (REWA)', highwayCorridor: 'NH-30 & NH-39 Vindhya Corridor' },
  { name: 'Ratlam', slug: 'ratlam', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Indore International Airport', airportCode: 'IDR', railwayStations: 'Ratlam Junction (RTM)', highwayCorridor: 'Delhi-Mumbai Expressway (NE-4)' },
  { name: 'Dewas', slug: 'dewas', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Devi Ahilyabai Holkar Intl Indore', airportCode: 'IDR', railwayStations: 'Dewas Junction (DWX)', highwayCorridor: 'NH-52 Malwa Corridor' },
  { name: 'Katni', slug: 'katni', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Jabalpur Airport', airportCode: 'JLR', railwayStations: 'Katni Junction (KTE)', highwayCorridor: 'NH-30 & NH-43 junction' },
  { name: 'Singrauli', slug: 'singrauli', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Varanasi / Prayagraj Airport', airportCode: 'VNS', railwayStations: 'Singrauli (SGRL)', highwayCorridor: 'NH-39 corridor' },
  { name: 'Khandwa', slug: 'khandwa', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Indore International Airport', airportCode: 'IDR', railwayStations: 'Khandwa Junction (KNW)', highwayCorridor: 'NH-347 Nimar Corridor' },
  { name: 'Burhanpur', slug: 'burhanpur', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Jalgaon / Indore Airport', airportCode: 'JLG', railwayStations: 'Burhanpur (BAU)', highwayCorridor: 'NH-347B corridor' },
  { name: 'Chhindwara', slug: 'chhindwara', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Nagpur International Airport', airportCode: 'NAG', railwayStations: 'Chhindwara Junction (CWA)', highwayCorridor: 'NH-547 Satpura Corridor' },
  { name: 'Khajuraho', slug: 'khajuraho', state: 'Madhya Pradesh', region: 'Central', tier: 'major', airportName: 'Khajuraho Airport', airportCode: 'HJR', railwayStations: 'Khajuraho (KURJ)', highwayCorridor: 'NH-39 Bundelkhand Heritage Route' },

  // Chhattisgarh
  { name: 'Bhilai', slug: 'bhilai', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Swami Vivekananda Airport Raipur', airportCode: 'RPR', railwayStations: 'Bhilai Power House (BPHB) & Durg (DURG)', highwayCorridor: 'NH-53 corridor' },
  { name: 'Durg', slug: 'durg', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Swami Vivekananda Airport Raipur', airportCode: 'RPR', railwayStations: 'Durg Junction (DURG)', highwayCorridor: 'NH-53 Mumbai-Kolkata Corridor' },
  { name: 'Korba', slug: 'korba', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Bilaspur / Raipur Airport', airportCode: 'PAB', railwayStations: 'Korba (KRBA)', highwayCorridor: 'NH-130 corridor' },
  { name: 'Rajnandgaon', slug: 'rajnandgaon', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Swami Vivekananda Airport Raipur', airportCode: 'RPR', railwayStations: 'Rajnandgaon (RJN)', highwayCorridor: 'NH-53 corridor' },
  { name: 'Jagdalpur', slug: 'jagdalpur', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Maa Danteshwari Airport Jagdalpur', airportCode: 'JGB', railwayStations: 'Jagdalpur (JDB)', highwayCorridor: 'NH-30 Bastar Corridor' },
  { name: 'Ambikapur', slug: 'ambikapur', state: 'Chhattisgarh', region: 'Central', tier: 'major', airportName: 'Ambikapur / Raipur Airport', airportCode: 'RPR', railwayStations: 'Ambikapur (ABKP)', highwayCorridor: 'NH-43 Surguja Corridor' },

  // Bihar
  { name: 'Gaya', slug: 'gaya', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Gaya International Airport', airportCode: 'GAY', railwayStations: 'Gaya Junction (GAYA)', highwayCorridor: 'NH-19 Grand Trunk Corridor' },
  { name: 'Bhagalpur', slug: 'bhagalpur', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Deoghar / Patna Airport', airportCode: 'DGH', railwayStations: 'Bhagalpur Junction (BGP)', highwayCorridor: 'NH-80 & NH-31 corridor' },
  { name: 'Muzaffarpur', slug: 'muzaffarpur', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Darbhanga / Patna Airport', airportCode: 'DBR', railwayStations: 'Muzaffarpur Junction (MFP)', highwayCorridor: 'NH-27 & NH-22 corridor' },
  { name: 'Darbhanga', slug: 'darbhanga', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Darbhanga Airport', airportCode: 'DBR', railwayStations: 'Darbhanga Junction (DBG)', highwayCorridor: 'NH-27 East-West Corridor' },
  { name: 'Purnia', slug: 'purnia', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Bagdogra / Darbhanga Airport', airportCode: 'IXB', railwayStations: 'Purnia Junction (PRNA)', highwayCorridor: 'NH-27 & NH-31 Seemanchal Link' },
  { name: 'Bihar Sharif', slug: 'bihar-sharif', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Patna International Airport', airportCode: 'PAT', railwayStations: 'Bihar Sharif Junction (BEHS)', highwayCorridor: 'NH-20 Magadh Corridor' },
  { name: 'Arrah', slug: 'arrah', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Patna International Airport', airportCode: 'PAT', railwayStations: 'Ara Junction (ARA)', highwayCorridor: 'NH-922 Patna-Buxar Highway' },
  { name: 'Begusarai', slug: 'begusarai', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Patna International Airport', airportCode: 'PAT', railwayStations: 'Begusarai (BGS) & Barauni Junction (BJU)', highwayCorridor: 'NH-31 corridor' },
  { name: 'Katihar', slug: 'katihar', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Bagdogra Airport', airportCode: 'IXB', railwayStations: 'Katihar Junction (KIR)', highwayCorridor: 'NH-31 & NH-131A corridor' },
  { name: 'Munger', slug: 'munger', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Deoghar / Patna Airport', airportCode: 'DGH', railwayStations: 'Munger (MGR) & Jamalpur (JMP)', highwayCorridor: 'NH-33 corridor' },
  { name: 'Chapra', slug: 'chapra', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Patna International Airport', airportCode: 'PAT', railwayStations: 'Chhapra Junction (CPR)', highwayCorridor: 'NH-19 & NH-31 Saran Link' },
  { name: 'Sasaram', slug: 'sasaram', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Varanasi / Gaya Airport', airportCode: 'VNS', railwayStations: 'Sasaram Junction (SSM)', highwayCorridor: 'NH-19 Grand Trunk Road' },
  { name: 'Bettiah', slug: 'bettiah', state: 'Bihar', region: 'East', tier: 'major', airportName: 'Patna / Gorakhpur Airport', airportCode: 'PAT', railwayStations: 'Bettiah (BTH)', highwayCorridor: 'NH-727 Champaran Corridor' },

  // Jharkhand
  { name: 'Bokaro', slug: 'bokaro', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Ranchi / Durgapur Airport', airportCode: 'IXR', railwayStations: 'Bokaro Steel City (BKSC)', highwayCorridor: 'NH-23 & NH-320 corridor' },
  { name: 'Deoghar', slug: 'deoghar', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Deoghar Airport', airportCode: 'DGH', railwayStations: 'Jasidih Junction (JSME)', highwayCorridor: 'NH-114A & NH-333 corridor' },
  { name: 'Hazaribagh', slug: 'hazaribagh', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Birsa Munda Airport Ranchi', airportCode: 'IXR', railwayStations: 'Hazaribagh Road (HZD) & Koderma (KQR)', highwayCorridor: 'NH-33 & NH-19 Grand Trunk link' },
  { name: 'Giridih', slug: 'giridih', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Deoghar Airport', airportCode: 'DGH', railwayStations: 'Parasnath (PNME) & Giridih (GRD)', highwayCorridor: 'NH-114A & NH-19 link' },
  { name: 'Ramgarh', slug: 'ramgarh', state: 'Jharkhand', region: 'East', tier: 'major', airportName: 'Birsa Munda Airport Ranchi', airportCode: 'IXR', railwayStations: 'Ramgarh Cantt (RMT)', highwayCorridor: 'NH-20 & NH-33 corridor' },

  // West Bengal
  { name: 'Howrah', slug: 'howrah', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Netaji Subhas Chandra Bose Intl Kolkata', airportCode: 'CCU', railwayStations: 'Howrah Junction (HWH)', highwayCorridor: 'NH-16 & NH-19 Grand Trunk Hub' },
  { name: 'Durgapur', slug: 'durgapur', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kazi Nazrul Islam Airport Andal', airportCode: 'RDP', railwayStations: 'Durgapur (DGR)', highwayCorridor: 'NH-19 Durgapur Expressway' },
  { name: 'Bardhaman', slug: 'bardhaman', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kazi Nazrul Islam / Kolkata Airport', airportCode: 'RDP', railwayStations: 'Barddhaman Junction (BWN)', highwayCorridor: 'NH-19 Grand Trunk Road' },
  { name: 'Malda', slug: 'malda', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Bagdogra / Kolkata Airport', airportCode: 'IXB', railwayStations: 'Malda Town (MLDT)', highwayCorridor: 'NH-12 North Bengal Corridor' },
  { name: 'Kharagpur', slug: 'kharagpur', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Netaji Subhas Chandra Bose Intl Kolkata', airportCode: 'CCU', railwayStations: 'Kharagpur Junction (KGP)', highwayCorridor: 'NH-16 & NH-49 junction' },
  { name: 'Haldia', slug: 'haldia', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kolkata International Airport', airportCode: 'CCU', railwayStations: 'Haldia (HLZ)', highwayCorridor: 'NH-116 Coastal Corridor' },
  { name: 'Darjeeling', slug: 'darjeeling', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Bagdogra International Airport', airportCode: 'IXB', railwayStations: 'New Jalpaiguri (NJP)', highwayCorridor: 'NH-110 Hill Cart Road' },
  { name: 'Kalyani', slug: 'kalyani', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kolkata International Airport', airportCode: 'CCU', railwayStations: 'Kalyani (KYI)', highwayCorridor: 'Kalyani Expressway & NH-12' },
  { name: 'Krishnanagar', slug: 'krishnanagar', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kolkata International Airport', airportCode: 'CCU', railwayStations: 'Krishnanagar City (KNJ)', highwayCorridor: 'NH-12 corridor' },
  { name: 'Jalpaiguri', slug: 'jalpaiguri', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Bagdogra International Airport', airportCode: 'IXB', railwayStations: 'New Jalpaiguri (NJP) & Jalpaiguri Road (JPE)', highwayCorridor: 'NH-27 & NH-31 Dooars Link' },
  { name: 'Baharampur', slug: 'baharampur', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kolkata International Airport', airportCode: 'CCU', railwayStations: 'Berhampore Court (BPC)', highwayCorridor: 'NH-12 Murshidabad Corridor' },
  { name: 'Bankura', slug: 'bankura', state: 'West Bengal', region: 'East', tier: 'major', airportName: 'Kazi Nazrul Islam Airport Andal', airportCode: 'RDP', railwayStations: 'Bankura Junction (BQA)', highwayCorridor: 'NH-14 Rarh Corridor' },

  // Odisha
  { name: 'Rourkela', slug: 'rourkela', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Rourkela Airport', airportCode: 'RRK', railwayStations: 'Rourkela Junction (ROU)', highwayCorridor: 'NH-143 & NH-49 corridor' },
  { name: 'Berhampur', slug: 'berhampur', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Bhubaneswar International Airport', airportCode: 'BBI', railwayStations: 'Brahmapur (BAM)', highwayCorridor: 'NH-16 East Coast Corridor' },
  { name: 'Sambalpur', slug: 'sambalpur', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Jharsuguda Veer Surendra Sai Airport', airportCode: 'JRG', railwayStations: 'Sambalpur Junction (SBP)', highwayCorridor: 'NH-53 & NH-55 junction' },
  { name: 'Puri', slug: 'puri', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Biju Patnaik Intl Bhubaneswar', airportCode: 'BBI', railwayStations: 'Puri Terminus (PURI)', highwayCorridor: 'NH-316 Bhubaneswar-Puri Marine Drive' },
  { name: 'Balasore', slug: 'balasore', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Bhubaneswar / Kolkata Airport', airportCode: 'BBI', railwayStations: 'Balasore (BLS)', highwayCorridor: 'NH-16 East Coast Highway' },
  { name: 'Jharsuguda', slug: 'jharsuguda', state: 'Odisha', region: 'East', tier: 'major', airportName: 'Veer Surendra Sai Airport Jharsuguda', airportCode: 'JRG', railwayStations: 'Jharsuguda Junction (JSG)', highwayCorridor: 'NH-49 corridor' },

  // Tamil Nadu
  { name: 'Salem', slug: 'salem', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Salem / Coimbatore Airport', airportCode: 'SXV', railwayStations: 'Salem Junction (SA)', highwayCorridor: 'NH-44 & NH-544 junction' },
  { name: 'Tirunelveli', slug: 'tirunelveli', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Thoothukudi / Madurai Airport', airportCode: 'TCR', railwayStations: 'Tirunelveli Junction (TEN)', highwayCorridor: 'NH-44 Southern Corridor' },
  { name: 'Tiruppur', slug: 'tiruppur', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Coimbatore International Airport', airportCode: 'CJB', railwayStations: 'Tiruppur (TUP)', highwayCorridor: 'NH-544 Western TN Corridor' },
  { name: 'Erode', slug: 'erode', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Coimbatore / Salem Airport', airportCode: 'CJB', railwayStations: 'Erode Junction (ED)', highwayCorridor: 'NH-544 corridor' },
  { name: 'Vellore', slug: 'vellore', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Chennai International Airport', airportCode: 'MAA', railwayStations: 'Katpadi Junction (KPD)', highwayCorridor: 'NH-48 Chennai-Bengaluru Highway' },
  { name: 'Thoothukudi', slug: 'thoothukudi', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Tuticorin Airport', airportCode: 'TCR', railwayStations: 'Tuticorin (TN)', highwayCorridor: 'NH-38 & NH-138 Port Corridor' },
  { name: 'Thanjavur', slug: 'thanjavur', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Tiruchirappalli International Airport', airportCode: 'TRZ', railwayStations: 'Thanjavur Junction (TJ)', highwayCorridor: 'NH-83 Cauvery Delta Corridor' },
  { name: 'Dindigul', slug: 'dindigul', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Madurai International Airport', airportCode: 'IXM', railwayStations: 'Dindigul Junction (DG)', highwayCorridor: 'NH-44 & NH-83 corridor' },
  { name: 'Nagercoil', slug: 'nagercoil', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Thiruvananthapuram Intl Airport', airportCode: 'TRV', railwayStations: 'Nagercoil Junction (NCJ)', highwayCorridor: 'NH-44 & NH-66 Southern Tip' },
  { name: 'Hosur', slug: 'hosur', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Kempegowda International Bengaluru', airportCode: 'BLR', railwayStations: 'Hosur (HSRA)', highwayCorridor: 'NH-44 Bengaluru-Chennai Corridor' },
  { name: 'Kanchipuram', slug: 'kanchipuram', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Chennai International Airport', airportCode: 'MAA', railwayStations: 'Kanchipuram (CJ)', highwayCorridor: 'NH-48 corridor' },
  { name: 'Ooty', slug: 'ooty', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Coimbatore International Airport', airportCode: 'CJB', railwayStations: 'Mettupalayam (MTP) & Udagamandalam (UAM)', highwayCorridor: 'NH-181 Nilgiris Corridor' },
  { name: 'Kanyakumari', slug: 'kanyakumari', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Thiruvananthapuram Intl Airport', airportCode: 'TRV', railwayStations: 'Kanniyakumari (CAPE)', highwayCorridor: 'NH-44 Southern Terminus' },
  { name: 'Rameswaram', slug: 'rameswaram', state: 'Tamil Nadu', region: 'South', tier: 'major', airportName: 'Madurai International Airport', airportCode: 'IXM', railwayStations: 'Rameswaram (RMM)', highwayCorridor: 'NH-87 East Coast Pilgrim Route' },
  { name: 'Puducherry', slug: 'puducherry', state: 'Puducherry', region: 'South', tier: 'major', airportName: 'Puducherry / Chennai Intl Airport', airportCode: 'PNY', railwayStations: 'Puducherry (PDY) & Villupuram (VM)', highwayCorridor: 'ECR & NH-32 Coastal Highway' },

  // Karnataka
  { name: 'Hubballi', slug: 'hubballi', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Hubballi Airport', airportCode: 'HBX', railwayStations: 'SSS Hubballi Junction (UBL)', highwayCorridor: 'NH-48 & NH-67 corridor' },
  { name: 'Dharwad', slug: 'dharwad', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Hubballi Airport', airportCode: 'HBX', railwayStations: 'Dharwad (DWR)', highwayCorridor: 'NH-48 Golden Quadrilateral' },
  { name: 'Belagavi', slug: 'belagavi', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Belagavi Airport', airportCode: 'IXG', railwayStations: 'Belagavi (BGM)', highwayCorridor: 'NH-48 Pune-Bengaluru Expressway' },
  { name: 'Kalaburagi', slug: 'kalaburagi', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Kalaburagi Airport', airportCode: 'GBI', railwayStations: 'Kalaburagi Junction (KLBG)', highwayCorridor: 'NH-50 Deccan Corridor' },
  { name: 'Davanagere', slug: 'davanagere', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Hubballi / Shivamogga Airport', airportCode: 'HBX', railwayStations: 'Davanagere (DVG)', highwayCorridor: 'NH-48 Golden Quadrilateral' },
  { name: 'Ballari', slug: 'ballari', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Jindal Vijayanagar / Hubballi Airport', airportCode: 'VDY', railwayStations: 'Ballari Junction (BAY)', highwayCorridor: 'NH-67 Hampi Corridor' },
  { name: 'Shivamogga', slug: 'shivamogga', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Shivamogga Kuvempu Airport', airportCode: 'RQY', railwayStations: 'Shivamogga Town (SMET)', highwayCorridor: 'NH-69 & NH-206 Malnad Corridor' },
  { name: 'Tumakuru', slug: 'tumakuru', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Kempegowda International Bengaluru', airportCode: 'BLR', railwayStations: 'Tumakuru (TK)', highwayCorridor: 'NH-48 Bengaluru-Pune Corridor' },
  { name: 'Udupi', slug: 'udupi', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Mangaluru International Airport', airportCode: 'IXE', railwayStations: 'Udupi (UD)', highwayCorridor: 'NH-66 Coastal Highway' },
  { name: 'Vijayapura', slug: 'vijayapura', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Kalaburagi / Belagavi Airport', airportCode: 'GBI', railwayStations: 'Vijayapura (BJP)', highwayCorridor: 'NH-50 & NH-52 corridor' },
  { name: 'Bidar', slug: 'bidar', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Bidar / Hyderabad Intl Airport', airportCode: 'HYD', railwayStations: 'Bidar (BIDR)', highwayCorridor: 'NH-65 & NH-50 link' },
  { name: 'Hassan', slug: 'hassan', state: 'Karnataka', region: 'South', tier: 'major', airportName: 'Mysuru / Bengaluru Intl Airport', airportCode: 'MYQ', railwayStations: 'Hassan Junction (HAS)', highwayCorridor: 'NH-75 Bengaluru-Mangaluru Highway' },

  // Kerala
  { name: 'Thrissur', slug: 'thrissur', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Cochin International Airport', airportCode: 'COK', railwayStations: 'Thrissur (TCR)', highwayCorridor: 'NH-544 & NH-66 corridor' },
  { name: 'Kollam', slug: 'kollam', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Thiruvananthapuram Intl Airport', airportCode: 'TRV', railwayStations: 'Kollam Junction (QLN)', highwayCorridor: 'NH-66 Backwaters Corridor' },
  { name: 'Kannur', slug: 'kannur', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Kannur International Airport', airportCode: 'CNN', railwayStations: 'Kannur (CAN)', highwayCorridor: 'NH-66 Malabar Highway' },
  { name: 'Alappuzha', slug: 'alappuzha', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Cochin International Airport', airportCode: 'COK', railwayStations: 'Alappuzha (ALLP)', highwayCorridor: 'NH-66 Coastal Highway' },
  { name: 'Kottayam', slug: 'kottayam', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Cochin International Airport', airportCode: 'COK', railwayStations: 'Kottayam (KTYM)', highwayCorridor: 'MC Road & NH-183 corridor' },
  { name: 'Palakkad', slug: 'palakkad', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Coimbatore International Airport', airportCode: 'CJB', railwayStations: 'Palakkad Junction (PGT)', highwayCorridor: 'NH-544 Palakkad Gap Corridor' },
  { name: 'Malappuram', slug: 'malappuram', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Calicut International Airport', airportCode: 'CCJ', railwayStations: 'Tirur (TIR) & Kozhikode (CLT)', highwayCorridor: 'NH-66 & NH-966 corridor' },
  { name: 'Munnar', slug: 'munnar', state: 'Kerala', region: 'South', tier: 'major', airportName: 'Cochin International Airport', airportCode: 'COK', railwayStations: 'Aluva (AWY) & Ernakulam (ERS)', highwayCorridor: 'NH-85 Western Ghats Highway' },

  // Telangana
  { name: 'Warangal', slug: 'warangal', state: 'Telangana', region: 'South', tier: 'major', airportName: 'Rajiv Gandhi Intl Hyderabad', airportCode: 'HYD', railwayStations: 'Kazipet Junction (KZJ) & Warangal (WL)', highwayCorridor: 'NH-163 Hyderabad-Warangal Highway' },
  { name: 'Nizamabad', slug: 'nizamabad', state: 'Telangana', region: 'South', tier: 'major', airportName: 'Rajiv Gandhi Intl Hyderabad', airportCode: 'HYD', railwayStations: 'Nizamabad Junction (NZB)', highwayCorridor: 'NH-44 North-South Corridor' },
  { name: 'Karimnagar', slug: 'karimnagar', state: 'Telangana', region: 'South', tier: 'major', airportName: 'Rajiv Gandhi Intl Hyderabad', airportCode: 'HYD', railwayStations: 'Karimnagar (KRMR)', highwayCorridor: 'NH-563 corridor' },
  { name: 'Khammam', slug: 'khammam', state: 'Telangana', region: 'South', tier: 'major', airportName: 'Vijayawada / Hyderabad Intl Airport', airportCode: 'VGA', railwayStations: 'Khammam (KMT)', highwayCorridor: 'NH-365BB Khammam-Suryapet link' },
  { name: 'Secunderabad', slug: 'secunderabad', state: 'Telangana', region: 'South', tier: 'major', airportName: 'Rajiv Gandhi Intl Hyderabad', airportCode: 'HYD', railwayStations: 'Secunderabad Junction (SC)', highwayCorridor: 'NH-44 & Outer Ring Road' },

  // Andhra Pradesh
  { name: 'Guntur', slug: 'guntur', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Vijayawada International Airport', airportCode: 'VGA', railwayStations: 'Guntur Junction (GNT)', highwayCorridor: 'NH-16 Golden Quadrilateral' },
  { name: 'Nellore', slug: 'nellore', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Tirupati / Chennai Intl Airport', airportCode: 'TIR', railwayStations: 'Nellore (NLR)', highwayCorridor: 'NH-16 East Coast Corridor' },
  { name: 'Kurnool', slug: 'kurnool', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Kurnool Orvakal Airport', airportCode: 'KJB', railwayStations: 'Kurnool City (KRNT)', highwayCorridor: 'NH-44 Bengaluru-Hyderabad Highway' },
  { name: 'Rajahmundry', slug: 'rajahmundry', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Rajahmundry Airport', airportCode: 'RJA', railwayStations: 'Rajahmundry (RJY)', highwayCorridor: 'NH-16 Godavari Corridor' },
  { name: 'Kakinada', slug: 'kakinada', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Rajahmundry Airport', airportCode: 'RJA', railwayStations: 'Kakinada Town (CCT)', highwayCorridor: 'NH-216 Coastal Highway' },
  { name: 'Kadapa', slug: 'kadapa', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Kadapa Airport', airportCode: 'CDP', railwayStations: 'Kadapa (HX)', highwayCorridor: 'NH-40 Rayalaseema Corridor' },
  { name: 'Anantapur', slug: 'anantapur', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Kempegowda Intl Bengaluru', airportCode: 'BLR', railwayStations: 'Anantapur (ATP)', highwayCorridor: 'NH-44 North-South Expressway' },
  { name: 'Eluru', slug: 'eluru', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Vijayawada International Airport', airportCode: 'VGA', railwayStations: 'Eluru (EE)', highwayCorridor: 'NH-16 East Coast Corridor' },
  { name: 'Ongole', slug: 'ongole', state: 'Andhra Pradesh', region: 'South', tier: 'major', airportName: 'Vijayawada International Airport', airportCode: 'VGA', railwayStations: 'Ongole (OGL)', highwayCorridor: 'NH-16 corridor' },

  // North-East States & Sikkim
  { name: 'Dibrugarh', slug: 'dibrugarh', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Dibrugarh Airport', airportCode: 'DIB', railwayStations: 'Dibrugarh (DBRG)', highwayCorridor: 'NH-15 Upper Assam Corridor' },
  { name: 'Jorhat', slug: 'jorhat', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Jorhat Rowriah Airport', airportCode: 'JRH', railwayStations: 'Jorhat Town (JTTN) & Mariani (MXN)', highwayCorridor: 'NH-37 Assam Trunk Road' },
  { name: 'Tezpur', slug: 'tezpur', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Tezpur Salonibari Airport', airportCode: 'TEZ', railwayStations: 'Dekargaon (DKGN) & Rangapara (RPAN)', highwayCorridor: 'NH-15 North Bank Corridor' },
  { name: 'Tinsukia', slug: 'tinsukia', state: 'Assam', region: 'North-East', tier: 'major', airportName: 'Dibrugarh Airport', airportCode: 'DIB', railwayStations: 'New Tinsukia Junction (NTSK)', highwayCorridor: 'NH-15 & NH-315 corridor' },
  { name: 'Gangtok', slug: 'gangtok', state: 'Sikkim', region: 'North-East', tier: 'major', airportName: 'Pakyong / Bagdogra Airport', airportCode: 'IXB', railwayStations: 'New Jalpaiguri (NJP)', highwayCorridor: 'NH-10 Teesta Valley Highway' },
  { name: 'Itanagar', slug: 'itanagar', state: 'Arunachal Pradesh', region: 'North-East', tier: 'major', airportName: 'Donyi Polo Airport Itanagar', airportCode: 'HGI', railwayStations: 'Naharlagun (NHLN)', highwayCorridor: 'NH-415 Trans-Arunachal Highway' },
  { name: 'Dimapur', slug: 'dimapur', state: 'Nagaland', region: 'North-East', tier: 'major', airportName: 'Dimapur Airport', airportCode: 'DMU', railwayStations: 'Dimapur (DMV)', highwayCorridor: 'NH-29 Nagaland Corridor' },
  { name: 'Kohima', slug: 'kohima', state: 'Nagaland', region: 'North-East', tier: 'major', airportName: 'Dimapur Airport', airportCode: 'DMU', railwayStations: 'Dimapur (DMV)', highwayCorridor: 'NH-29 & NH-2 corridor' },
  { name: 'Aizawl', slug: 'aizawl', state: 'Mizoram', region: 'North-East', tier: 'major', airportName: 'Lengpui Airport Aizawl', airportCode: 'AJL', railwayStations: 'Silchar (SCL) / Sairang', highwayCorridor: 'NH-306 & NH-6 corridor' },

  // Remaining Union Territories & Goa Hubs
  { name: 'Panaji', slug: 'panaji', state: 'Goa', region: 'West', tier: 'major', airportName: 'Manohar Intl (GOX) & Dabolim (GOI)', airportCode: 'GOI', railwayStations: 'Karmali (KRMI) & Thivim (THVM)', highwayCorridor: 'NH-66 Konkan Coastal Highway' },
  { name: 'Margao', slug: 'margao', state: 'Goa', region: 'West', tier: 'major', airportName: 'Dabolim International Airport', airportCode: 'GOI', railwayStations: 'Madgaon Junction (MAO)', highwayCorridor: 'NH-66 South Goa Corridor' },
  { name: 'Port Blair', slug: 'port-blair', state: 'Andaman & Nicobar', region: 'South', tier: 'major', airportName: 'Veer Savarkar International Airport', airportCode: 'IXZ', railwayStations: 'Island Air & Sea Port Connectivity', highwayCorridor: 'NH-4 Andaman Trunk Road' },
  { name: 'Daman', slug: 'daman', state: 'Dadra & Nagar Haveli and Daman & Diu', region: 'West', tier: 'major', airportName: 'Surat International Airport', airportCode: 'STV', railwayStations: 'Vapi (VAPI)', highwayCorridor: 'NH-48 Western Corridor' },
  { name: 'Silvassa', slug: 'silvassa', state: 'Dadra & Nagar Haveli and Daman & Diu', region: 'West', tier: 'major', airportName: 'Surat International Airport', airportCode: 'STV', railwayStations: 'Vapi (VAPI)', highwayCorridor: 'NH-48 Industrial Link' },
];

// Canonical Indian city aliases so alternate spellings never duplicate existing cities in the same state
const CITY_ALIAS_TO_CANONICAL: Record<string, string> = {
  bangalore: 'bengaluru',
  gurgaon: 'gurugram',
  allahabad: 'prayagraj',
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  baroda: 'vadodara',
  cochin: 'kochi',
  trivandrum: 'thiruvananthapuram',
  calicut: 'kozhikode',
  alleppey: 'alappuzha',
  mysore: 'mysuru',
  mangalore: 'mangaluru',
  belgaum: 'belagavi',
  hubli: 'hubballi',
  gulbarga: 'kalaburagi',
  shimoga: 'shivamogga',
  bijapur: 'vijayapura',
  bellary: 'ballari',
  'chhatrapati-sambhajinagar': 'aurangabad',
  ahilyanagar: 'ahmednagar',
  dharashiv: 'osmanabad',
  narmadapuram: 'hoshangabad',
  pondicherry: 'puducherry',
  vizag: 'visakhapatnam',
  rajamahendravaram: 'rajahmundry',
  bardhaman: 'burdwan',
  barddhaman: 'burdwan',
  midnapore: 'medinipur',
  berhampore: 'baharampur',
  kanthi: 'contai',
  chuchura: 'chinsurah',
  srirampur: 'serampore',
  shrirampur: 'serampore',
  siuri: 'suri',
  ara: 'arrah',
  chhapra: 'chapra',
  baleswar: 'balasore',
  brahmapur: 'berhampur',
  panjim: 'panaji',
  madgaon: 'margao',
  tatanagar: 'jamshedpur',
  daltonganj: 'medininagar',
  bokaro: 'chas',
  'bokaro-steel-city': 'chas',
  kanniyakumari: 'kanyakumari',
  udhagamandalam: 'ooty',
  tanjore: 'thanjavur',
  tuticorin: 'thoothukudi',
  tiruchi: 'tiruchirappalli',
  trichy: 'tiruchirappalli',
  ropar: 'rupnagar',
  alibaug: 'alibag',
  badaun: 'budaun',
  'mughal-sarai': 'mughalsarai',
  'chandannagar': 'chandannagar',
  'chandan-nagar': 'chandannagar',
  'bhowanipore': 'bhawanipur',
  'kidderpore': 'khidderpore',
  'bolpur-santiniketan': 'bolpur-santiniketan',
  'hazaribag': 'hazaribagh',
  'hosapete': 'hospet',
  'firozpur': 'ferozepur',
  'ferozepur-city': 'ferozepur',
  'durgapur-steel-city': 'durgapur',
  'kalyani-town': 'kalyani',
  'ambala-city': 'ambala',
  'bhiwani-city': 'bhiwani',
  'hapur-city': 'hapur',
  'sambhal-city': 'sambhal',
  'kasganj-city': 'kasganj',
  'sri-ganganagar': 'sriganganagar',
  'gaya-ji': 'gaya',
  'new-chandigarh': 'new-chandigarh',
  'along': 'aalo',
  'geyzing': 'gyalshing',
  'siaha': 'saiha',
  'sohra': 'cherrapunji',
  'swaraj-dweep': 'havelock-island',
  'shaheed-dweep': 'neil-island',
};

export function normalizeIndianStateName(state: string): string {
  const s = String(state || '').trim();
  if (s === 'Chandigarh & Punjab') return 'Chandigarh';
  return s;
}

function canonicalCityKey(slug: string, name: string): string {
  const base = (slug || slugifyBasic(name)).toLowerCase().trim();
  return CITY_ALIAS_TO_CANONICAL[base] || base;
}

function slugifyBasic(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

// Keep ALL original 710 slugs untouched first, then append unique new all-India cities, towns & metro areas.
function buildDeduplicatedRegistry() {
  const seenSlugs = new Set<string>();
  const seenStateCanon = new Set<string>();
  const seenStateName = new Set<string>();
  const citiesOnly: IndianMajorCity[] = [];
  const localitiesOnly: IndianMajorCity[] = [];
  const all: IndianMajorCity[] = [];

  const registerExisting = (city: IndianMajorCity) => {
    const slugKey = city.slug.toLowerCase().trim();
    if (!slugKey || seenSlugs.has(slugKey)) return;
    const stateNorm = normalizeIndianStateName(city.state).toLowerCase();
    const canon = canonicalCityKey(slugKey, city.name);
    seenSlugs.add(slugKey);
    seenStateCanon.add(`${stateNorm}::${canon}`);
    seenStateName.add(`${stateNorm}::${city.name.toLowerCase().trim()}`);
    if (city.isLocality) {
      localitiesOnly.push(city);
    } else {
      citiesOnly.push(city);
    }
    all.push(city);
  };

  // 1. Existing cities & Kolkata areas FIRST (100% preserved slugs & zero breaking URL changes)
  for (const city of [...RAW_INDIAN_MAJOR_CITIES, ...EXTRA_INDIAN_CITIES]) {
    registerExisting(city);
  }
  for (const area of KOLKATA_LOCAL_AREAS) {
    registerExisting(area);
  }

  // 2. Append comprehensive all-India states, towns, hubs & metro localities with strict duplicate protection
  for (const rawCity of ALL_INDIA_EXTRA_LOCATIONS) {
    const stateNorm = normalizeIndianStateName(rawCity.state).toLowerCase();
    const nameKey = rawCity.name.toLowerCase().trim();
    const canon = canonicalCityKey(rawCity.slug, rawCity.name);

    // Skip if already exists in this state (exact name OR canonical alias)
    if (seenStateName.has(`${stateNorm}::${nameKey}`) || seenStateCanon.has(`${stateNorm}::${canon}`)) {
      continue;
    }

    // Disambiguate slug ONLY if another state already uses that exact slug (e.g., Bilaspur CG vs Bilaspur HP)
    let finalSlug = rawCity.slug.toLowerCase().trim();
    if (!finalSlug) continue;
    if (seenSlugs.has(finalSlug)) {
      const candidate = `${finalSlug}-${slugifyBasic(rawCity.state)}`;
      if (seenSlugs.has(candidate)) continue;
      finalSlug = candidate;
    }

    const entry: IndianMajorCity = {
      ...rawCity,
      slug: finalSlug,
    };

    seenSlugs.add(finalSlug);
    seenStateCanon.add(`${stateNorm}::${canon}`);
    seenStateName.add(`${stateNorm}::${nameKey}`);
    if (entry.isLocality) {
      localitiesOnly.push(entry);
    } else {
      citiesOnly.push(entry);
    }
    all.push(entry);
  }

  return { citiesOnly, localitiesOnly, all };
}

const REGISTRY_RESULT = buildDeduplicatedRegistry();

export const INDIAN_CITIES_ONLY: IndianMajorCity[] = REGISTRY_RESULT.citiesOnly;
export const INDIAN_LOCALITIES_ONLY: IndianMajorCity[] = REGISTRY_RESULT.localitiesOnly;
export const INDIAN_MAJOR_CITIES: IndianMajorCity[] = REGISTRY_RESULT.all;

export const ALL_INDIAN_STATES: string[] = Array.from(
  new Set(INDIAN_MAJOR_CITIES.map((c) => normalizeIndianStateName(c.state)))
).sort((a, b) => a.localeCompare(b));

export const ALL_LOCALITY_PARENT_CITIES: string[] = Array.from(
  new Set(
    INDIAN_LOCALITIES_ONLY.map((c) => c.parentCity).filter((v): v is string => Boolean(v))
  )
).sort((a, b) => a.localeCompare(b));

export function slugifyCitySegment(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function buildCityLandingPageSlug(citySlug: string, destinationSlug?: string): string {
  const cleanCity = slugifyCitySegment(citySlug);
  if (!destinationSlug) {
    return `tour-packages-from-${cleanCity}`;
  }
  const cleanDest = slugifyCitySegment(destinationSlug);
  return `${cleanDest}-tour-packages-from-${cleanCity}`;
}

export function buildTourDisplayLabel(tour: TourPackage, customLabel?: string): string {
  if (customLabel && customLabel.trim()) {
    return customLabel.trim().replace(/\s*package$/i, '').trim();
  }
  const titleHead = String(tour.title || '').split('|')[0].trim();
  if (titleHead) {
    const cleaned = titleHead.replace(/\s*packages?$/i, '').trim();
    if (cleaned) return cleaned;
  }
  const days = Number(tour.durationDays || 0);
  const dest = String(tour.destination || '').split(',')[0].trim() || 'Holiday';
  return days > 0 ? `${days} Days ${dest} Tour` : `${dest} Tour`;
}

export function buildTourCityLandingPageSlug(
  citySlug: string,
  tour: TourPackage,
  customSlugPrefix?: string
): string {
  const cleanCity = slugifyCitySegment(citySlug);
  const rawBase =
    (customSlugPrefix && customSlugPrefix.trim()) ||
    `${buildTourDisplayLabel(tour)} package`;
  const cleanBase = slugifyCitySegment(rawBase);
  const baseWithPackage = cleanBase.includes('package') || cleanBase.includes('tour')
    ? cleanBase
    : `${cleanBase}-tour-package`;
  return `${baseWithPackage}-from-${cleanCity}`;
}

export function applyCitySeoTemplate(
  template: string,
  vars: {
    destination: string;
    city: string;
    state: string;
    airport: string;
    airportCode: string;
    railway: string;
    price: string;
    agency: string;
    region?: string;
    bestSeason?: string;
    tour?: string;
    duration?: string;
  }
): string {
  return String(template || '')
    .replace(/\{tour\}/gi, vars.tour || `${vars.destination} Tour`)
    .replace(/\{duration\}/gi, vars.duration || '')
    .replace(/\{destination\}/gi, vars.destination)
    .replace(/\{city\}/gi, vars.city)
    .replace(/\{state\}/gi, vars.state)
    .replace(/\{airport\}/gi, vars.airport)
    .replace(/\{airportCode\}/gi, vars.airportCode)
    .replace(/\{railway\}/gi, vars.railway)
    .replace(/\{price\}/gi, vars.price)
    .replace(/\{agency\}/gi, vars.agency)
    .replace(/\{region\}/gi, vars.region || 'India')
    .replace(/\{bestSeason\}/gi, vars.bestSeason || 'year-round')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clampSeoLength(text: string, maxLen: number, suffix?: string): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  if (suffix && maxLen > suffix.length + 12) {
    const bodyLimit = maxLen - suffix.length;
    const trimmed = clean.slice(0, bodyLimit).replace(/\s+\S*$/, '').trim();
    return `${trimmed}${suffix}`;
  }
  return `${clean.slice(0, maxLen - 3).replace(/\s+\S*$/, '').trim()}...`;
}

// Stable deterministic hash so every city/destination pair always receives a distinct variation angle
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const DEST_META_TITLE_VARIANTS = [
  '{destination} Tour Packages from {city} | {agency}',
  '{destination} Trip from {city} – Custom Plans | {agency}',
  'Best {destination} Packages from {city} ({airportCode}) | {agency}',
  '{destination} Holiday Packages Ex-{city} | {agency}',
  'Custom {destination} Tour from {city} | {agency}',
  '{destination} Family & Couple Tours from {city} | {agency}',
  'Book {destination} Package from {city} | {agency}',
  '{destination} Vacation Plans from {city}, {state} | {agency}',
];

const HUB_META_TITLE_VARIANTS = [
  'Tour Packages from {city} – India & Global | {agency}',
  'Holiday & Yatra Packages from {city} | {agency}',
  'Best Travel Agency Packages Ex-{city} ({airportCode}) | {agency}',
  'Custom Family & Honeymoon Tours from {city} | {agency}',
  'Book Tours from {city}, {state} | {agency}',
];

const DEST_META_DESC_VARIANTS = [
  'Plan a custom {destination} tour from {city}. Fly via {airportCode} or take trains from {railway}. Verified hotels & private cab with {agency}.',
  'Book customized {destination} packages ex-{city}, {state}. Direct assistance for {airportCode} flights, verified stays & private transfers.',
  'Traveling from {city} to {destination}? Compare family & honeymoon itineraries with {airportCode} flight sync, hotels & cab by {agency}.',
  'Discover {destination} from {city} ({state}) with tailored land packages. Includes vetted hotels, private chauffeur car & 24/7 support from {agency}.',
  'Tailored {destination} holiday packages for {city} travelers. Smooth rail & {airportCode} air arrival pickups, sightseeing & custom meals.',
  'Escape from {city} to {destination} with custom {bestSeason} plans. Private cabs, handpicked stays & instant WhatsApp quotes by {agency}.',
  '{destination} tour packages departing {city}. Align check-ins with {airportCode} flights or {railway} trains via {agency}.',
  'Explore top {destination} circuits from {city}, {state}. Private cars, trusted hotels & pure-veg meal options on request with {agency}.',
  'Your {city} to {destination} trip made simple. Curated sightseeing, airport transfers from {airportCode} arrival & dedicated {agency} desk.',
  'Handcrafted {destination} vacations for families, couples & groups in {city}. Request custom dates & personalized quotes at {agency}.',
  'Seamless {destination} itineraries from {city} ({airportCode}). Custom land plans covering private vehicle, verified rooms & guided tours.',
  'Curated {destination} packages from {city}. Ideal for {region} India travelers planning {bestSeason} holidays with {agency}.',
];

const HUB_META_DESC_VARIANTS = [
  'Book domestic & international tour packages from {city}. Verified hotels, private cab transfers & {airportCode} flight sync by {agency}.',
  'Looking for holidays from {city}, {state}? Explore Kashmir, Himachal, yatra & global trips with trusted hotels & 24/7 {agency} support.',
  'Plan family vacations, honeymoons & pilgrimages departing {city} ({airportCode}). Private chauffeur cars & custom itineraries with {agency}.',
  'Travelers in {city} can compare India & international packages. Seamless transfers linked to {airportCode} flights & {railway} trains.',
  'Customized tour agency packages ex-{city}, {state}. Tailored quotes, verified properties & dedicated on-ground support by {agency}.',
  'Top-rated holiday & sacred yatra circuits from {city}. Book tailored dates for families, couples & senior citizens with {agency}.',
];

const DEST_INTRO_VARIANTS = [
  'Travelers departing from {city} in {state} choose {agency} for stress-free {destination} holidays timed around flights out of {airport} ({airportCode}) and trains from {railway}. Every customized land package pairs inspected stays with a dedicated private cab, flexible sightseeing pace, and meal customization—whether you are planning a family vacation, honeymoon, or small-group getaway.',
  'If you are heading to {destination} from {city}, starting with verified local logistics saves time and effort. {agency} designs custom {destination} itineraries for {region} India guests traveling via {airportCode} or {railway}, bundling private transfers, trusted hotels, and clear inclusions tailored to your travel dates and group size.',
  'Looking for a reliable {destination} trip from {city} ({state})? Compare our ready-to-customize {destination} circuits below. We coordinate pickup timing directly with your {airport} ({airportCode}) landing or rail arrival from {railway}, provide experienced local drivers, and support vegetarian, Jain, or regional meal requests throughout your stay.',
  'From {city} to {destination}, a well-paced route makes every day memorable. {agency} specializes in tailor-made {destination} tours for couples, families, and senior travelers leaving from {airportCode} or {railway}. Browse the itineraries below and request a custom quote tailored for your exact travel month ({bestSeason}).',
  'Booking a {destination} tour from {city} is straightforward with transparent day-wise planning. All itineraries below are structured for smooth arrival transfers for guests originating from {city}, {state} via {airportCode} or {railway}. Upgrade hotel category, vehicle size, or extra nights anytime with {agency}.',
  'Discover curated {destination} experiences built around {city} departure schedules. Whether you travel during {bestSeason} for peak views or prefer quieter shoulder dates, {agency} arranges vetted accommodations, private sightseeing cars, and responsive ground coordination—ideal for travelers coming via {airport} ({airportCode}).',
];

const HUB_INTRO_VARIANTS = [
  'Planning your next holiday from {city} ({state})? {agency} offers customized domestic and international tour packages—covering Jammu & Kashmir, Himachal Pradesh, Ladakh, sacred yatras, and global getaways—timed smoothly around {airport} ({airportCode}) flights and {railway} train departures.',
  'Travelers across {city} and nearby {region} India districts rely on {agency} for transparent, end-to-end trip planning. Explore family vacations, honeymoon retreats, and pilgrimage circuits with verified hotels, private chauffeur vehicles, and 24/7 trip assistance.',
  'From quick mountain escapes to full international holidays, compare handpicked tour packages designed for guests leaving {city}, {state}. Share your travel dates from {airportCode} or {railway} to receive a personalized itinerary, hotel options, and instant WhatsApp quotation from {agency}.',
  'Discover trusted holiday planning in {city} with {agency}. Every custom itinerary includes vetted accommodations, private local transport, and flexible meal options tailored for families, couples, and senior travelers departing via {airportCode}.',
];

const SUBTITLE_VARIANTS = [
  'Custom {destination} plans departing {city} ({airportCode}) with verified hotels, private cabs & 24/7 ground help.',
  'Tailor-made {destination} itineraries for {city}, {state} travelers — request a personalized quote anytime.',
  'Flexible family, honeymoon & group {destination} tours timed around {city} flights and train arrivals.',
  'Direct pickup, inspected stays & private chauffeur vehicles for guests traveling from {city} to {destination}.',
];

export function stripRatesFromText(input?: string): string {
  if (!input) return '';
  return input
    .replace(/\s*transparent\s+pricing\s+from\s+(?:rs\.?|inr|₹)\s*[\d,]+\s*(?:land[-\s]*only)?/gi, ' custom quotes on request')
    .replace(/\s*[–—-]\s*from\s+(?:rs\.?|inr|₹)\s*[\d,]+(?:\s*(?:\/|\s*per\s*)person)?\+?/gi, '')
    .replace(/\s*(?:starting\s+(?:around|from|at)|beginning\s+(?:around|from|at)|packages?\s+start\s+at|start(?:s|ing)?\s+at|from)\s+(?:rs\.?|inr|₹)\s*[\d,]+(?:\+?\s*(?:(?:\/|\s*per\s*)person)?(?:\s*\(?\s*land[-\s]*only\s*\)?)?)?/gi, '')
    .replace(/\s*(?:rs\.?|inr|₹)\s*[\d,]+\+?(?:\s*(?:\/|\s*per\s*)person)?/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/\.{2,}/g, '.')
    .trim();
}

export function textContainsRate(input?: string): boolean {
  if (!input) return false;
  return /(?:rs\.?|inr|₹)\s*[\d,]+/i.test(input);
}

export function isRateFaqQuestion(question?: string): boolean {
  if (!question) return false;
  return /starting\s+(cost|price)|how\s+much\s+does/i.test(question);
}

export interface CityLandingTemplateOptions {
  titleTemplate?: string;
  metaTitleTemplate?: string;
  metaDescriptionTemplate?: string;
  focusKeywordTemplate?: string;
  ogImageOverride?: string;
  status?: 'published' | 'draft';
  agencyName?: string;
  useUniqueVariations?: boolean;
}

export function buildDestinationDisplayLabel(dest: DestinationMeta): string {
  const name = String(dest.name || '').trim();
  if (!name) return 'Holiday';
  return name;
}

export function computeStartingPriceForCityPage(
  dest: DestinationMeta | null,
  packages: TourPackage[]
): number {
  const published = packages.filter((p) => p.status !== 'draft');
  const relevant = dest
    ? published.filter((p) => matchPackageToDestination(p, dest.slug, dest))
    : published;

  const prices = relevant
    .map((p) => Number(p.discountedPrice || p.price || 0))
    .filter((n) => Number.isFinite(n) && n > 0);

  if (prices.length > 0) return Math.min(...prices);
  if (dest?.startingPrice && Number(dest.startingPrice) > 0) {
    return Number(dest.startingPrice);
  }
  return 6499;
}

export function generateUniqueSeoSnippetForCity(
  city: IndianMajorCity,
  dest: DestinationMeta | null,
  packages: TourPackage[],
  agencyName = 'Holidays Hunt',
  variantOffset = 0
): {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string;
  introContent: string;
  subtitle: string;
} {
  const destLabel = dest ? buildDestinationDisplayLabel(dest) : 'Domestic & International';
  const startingPriceNum = computeStartingPriceForCityPage(dest, packages);
  const priceText = `Rs. ${startingPriceNum.toLocaleString('en-IN')}`;
  const bestSeason = dest?.bestSeason || 'year-round';
  const seed = hashSeed(`${city.slug}::${dest?.slug || 'hub'}::${city.state}`) + variantOffset;

  const vars = {
    destination: destLabel,
    city: city.name,
    state: city.state,
    airport: city.airportName,
    airportCode: city.airportCode,
    railway: city.railwayStations,
    price: priceText,
    agency: agencyName,
    region: city.region,
    bestSeason,
  };

  const titlePool = dest ? DEST_META_TITLE_VARIANTS : HUB_META_TITLE_VARIANTS;
  const descPool = dest ? DEST_META_DESC_VARIANTS : HUB_META_DESC_VARIANTS;
  const introPool = dest ? DEST_INTRO_VARIANTS : HUB_INTRO_VARIANTS;

  const rawTitle = applyCitySeoTemplate(titlePool[seed % titlePool.length], vars);
  const metaTitle = clampSeoLength(rawTitle, 60, ` | ${agencyName}`);

  const rawDesc = applyCitySeoTemplate(descPool[(seed * 3 + 1) % descPool.length], vars);
  const metaDescription = clampSeoLength(rawDesc, 158);

  const introContent = applyCitySeoTemplate(introPool[(seed * 5 + 2) % introPool.length], vars);

  const subtitle = dest
    ? applyCitySeoTemplate(SUBTITLE_VARIANTS[(seed * 7 + 3) % SUBTITLE_VARIANTS.length], vars)
    : `Handpicked domestic, pilgrimage & international holiday packages starting from ${city.name} with verified stays & private cabs.`;

  const focusKeyword = dest
    ? `${destLabel} tour from ${city.name}`
    : `tour packages from ${city.name}`;

  const secondaryKeywords = dest
    ? [
        `${destLabel} tour packages from ${city.name}`,
        `${destLabel} trip from ${city.name}`,
        `${destLabel} package from ${city.name} price`,
        `${city.name} to ${destLabel} by flight (${city.airportCode})`,
        `${city.name} to ${destLabel} by train`,
        `best ${destLabel} travel agency in ${city.name}`,
        `${destLabel} itinerary from ${city.state}`,
        agencyName,
      ].join(', ')
    : [
        `tour packages from ${city.name}`,
        `best travel agency in ${city.name}`,
        `kashmir tour from ${city.name}`,
        `international tour packages from ${city.name}`,
        `family holiday from ${city.name}`,
        `vaishno devi tour from ${city.name}`,
        agencyName,
      ].join(', ');

  return {
    metaTitle,
    metaDescription,
    focusKeyword,
    secondaryKeywords,
    introContent,
    subtitle,
  };
}

export function generateCityLandingPageDraft(
  city: IndianMajorCity,
  dest: DestinationMeta | null,
  packages: TourPackage[],
  options: CityLandingTemplateOptions = {}
): CityLandingPage {
  const now = new Date().toISOString();
  const agency = options.agencyName?.trim() || 'Holidays Hunt';
  const useUnique = options.useUniqueVariations !== false;
  const pageType: CityLandingPage['pageType'] = dest ? 'destination-city' : 'city-hub';
  const destLabel = dest ? buildDestinationDisplayLabel(dest) : 'Domestic & International';
  const startingPriceNum = computeStartingPriceForCityPage(dest, packages);
  const priceText = `Rs. ${startingPriceNum.toLocaleString('en-IN')}`;
  const slug = buildCityLandingPageSlug(city.slug, dest?.slug);
  const bestSeason = dest?.bestSeason || 'year-round';

  const vars = {
    destination: destLabel,
    city: city.name,
    state: city.state,
    airport: city.airportName,
    airportCode: city.airportCode,
    railway: city.railwayStations,
    price: priceText,
    agency,
    region: city.region,
    bestSeason,
  };

  const uniqueSeo = generateUniqueSeoSnippetForCity(city, dest, packages, agency);

  const defaultH1 = dest
    ? `${destLabel} Tour Packages from ${city.name}`
    : `Holiday & Tour Packages from ${city.name}`;

  const title = options.titleTemplate
    ? applyCitySeoTemplate(options.titleTemplate, vars)
    : defaultH1;

  const destAirport = dest?.guide?.nearestAirport || 'the nearest destination airport';
  const destRail = dest?.guide?.nearestRailway || 'the nearest major railway junction';
  const idealDuration = dest?.guide?.idealDuration || '4 to 7 days';

  const howToReachByAir = dest
    ? `From ${city.name} (${city.state}), board direct or convenient 1-stop flights departing ${city.airportName} (${city.airportCode}) to ${destAirport}. ${agency} tracks your flight landing time and provides a private cab greeting right outside the terminal.`
    : `Fly smoothly from ${city.airportName} (${city.airportCode}) in ${city.name} to Srinagar (SXR), Jammu (IXJ), Chandigarh (IXC), Dehradun (DED), Delhi (DEL), or international gateways. Our ground fleet coordinates airport pickups and hotel drops.`;

  const howToReachByTrain = dest
    ? `Rail travelers from ${city.name} can take superfast or overnight express trains via ${city.railwayStations} to ${destRail}. ${agency} arranges prompt station pickups and flexible early check-in assistance.`
    : `Express and superfast trains depart regularly from ${city.railwayStations} connecting ${city.name} with Jammu Tawi, Katra (SVDK), Chandigarh, Delhi, and Haridwar for smooth rail-to-cab transfers.`;

  const howToReachByRoad = `Connected via ${city.highwayCorridor}. On arrival, travel comfortably in private chauffeur-driven Sedan, Innova Crysta, or Tempo Traveller vehicles arranged by ${agency}.`;

  // Use unique per-city templates by default so Google never flags mass-duplicate meta descriptions
  const metaTitle =
    !useUnique && options.metaTitleTemplate
      ? clampSeoLength(applyCitySeoTemplate(options.metaTitleTemplate, vars), 60, ` | ${agency}`)
      : uniqueSeo.metaTitle;

  const metaDescription =
    !useUnique && options.metaDescriptionTemplate
      ? clampSeoLength(applyCitySeoTemplate(options.metaDescriptionTemplate, vars), 158)
      : uniqueSeo.metaDescription;

  const focusKeyword =
    !useUnique && options.focusKeywordTemplate
      ? applyCitySeoTemplate(options.focusKeywordTemplate, vars)
      : uniqueSeo.focusKeyword;

  const introContent = uniqueSeo.introContent;
  const subtitle = uniqueSeo.subtitle;
  const secondaryKeywords = uniqueSeo.secondaryKeywords;

  // Direct, factual, concise Q&A pairs structured specifically for AI search citations & featured snippets (no hardcoded generic rates)
  const faqs: Array<{ question: string; answer: string }> = dest
    ? [
        {
          question: `What is included in a ${destLabel} tour package from ${city.name}?`,
          answer: `Land-only ${destLabel} packages for travelers from ${city.name} cover verified accommodation, private cab transfers, and planned sightseeing. Flights from ${city.airportCode} or train tickets from ${city.railwayStations} can be quoted separately based on your travel dates.`,
        },
        {
          question: `How do I travel from ${city.name} to ${destLabel}?`,
          answer: `You can fly from ${city.airportName} (${city.airportCode}) to ${destAirport}, or travel by rail from ${city.railwayStations} to ${destRail}. ${agency} provides dedicated private arrival transfers to your hotel.`,
        },
        {
          question: `How many days are ideal for a ${destLabel} trip from ${city.name}?`,
          answer: `Most travelers from ${city.name} (${city.state}) book ${idealDuration} to cover key highlights at a relaxed pace. Custom extensions, weekend plans, and multi-destination itineraries are available on request.`,
        },
        {
          question: `Can ${agency} customize meals, hotels, and flights for ${city.name} guests?`,
          answer: `Yes. ${agency} customizes hotel star categories, private vehicle type, vegetarian or Jain meal preferences, and pickup schedules aligned to your exact ${city.airportCode} flight or train arrival from ${city.name}.`,
        },
      ]
    : [
        {
          question: `Which tour packages are most booked from ${city.name}?`,
          answer: `Travelers from ${city.name} (${city.state}) most frequently book Jammu & Kashmir, Mata Vaishno Devi (Katra), Himachal Pradesh, Ladakh, and international holiday packages with verified hotels and private cabs.`,
        },
        {
          question: `How can I get a custom holiday quote from ${city.name}?`,
          answer: `Share your travel dates, group size, and preferred hotel category with ${agency} via WhatsApp or the enquiry form to receive a tailored day-wise itinerary and quotation.`,
        },
        {
          question: `Does ${agency} assist with flights and trains from ${city.name}?`,
          answer: `Yes. Our team aligns check-ins and arrival transfers with your flights from ${city.airportName} (${city.airportCode}) or trains from ${city.railwayStations}, and can assist with customized ticketing quotes.`,
        },
      ];

  const resolvedImage =
    options.ogImageOverride?.trim() ||
    dest?.ogImage ||
    dest?.heroImage ||
    packages.find((p) => (dest ? matchPackageToDestination(p, dest.slug, dest) : true))?.coverImage ||
    '';

  const canonicalUrl = `https://holidayshunt.com/${slug}`;

  return {
    id: `city-page-${slug}`,
    slug,
    pageType,
    cityName: city.name,
    citySlug: city.slug,
    cityState: city.state,
    isLocality: city.isLocality,
    parentCity: city.parentCity,
    destinationSlug: dest?.slug,
    destinationName: dest ? destLabel : undefined,
    title,
    subtitle,
    introContent,
    howToReachByAir,
    howToReachByTrain,
    howToReachByRoad,
    bestTimeTip: dest?.bestSeason || dest?.guide?.bestTimeToVisit || 'Year-round customizable departures',
    heroImage: resolvedImage,
    faqs,
    status: options.status || 'published',
    seo: {
      focusKeyword,
      secondaryKeywords,
      metaTitle,
      metaDescription,
      ogTitle: metaTitle,
      ogDescription: metaDescription,
      ogImage: resolvedImage,
      canonicalUrl,
      noIndex: false,
    },
    createdAt: now,
    updatedAt: now,
  };
}

const TOUR_META_TITLE_VARIANTS = [
  '{tour} from {city}',
  '{tour} Package from {city}',
  '{tour} from {city} | {agency}',
  'Book {tour} from {city}',
  '{tour} ex {city} ({duration})',
  '{tour} from {city} — Custom Plan',
  '{city}: {tour} Package',
  '{tour} from {city} — Private Cab',
];

const TOUR_META_DESC_VARIANTS = [
  'Book the {tour} package from {city}. Convenient departures via {airportCode}, verified hotels, private cab transfers & custom quote from {agency}.',
  'Planning the {tour} from {city}? Includes handpicked stays, dedicated driver & day-wise itinerary timed to {airportCode} flights. Get a quote.',
  'Reserve your {tour} ({duration}) from {city}, {state}. Private sightseeing, flexible meal options & local trip experts by {agency}.',
  'Customize the {tour} package from {city}. Direct pickup coordination for {airportCode} & rail travelers, clean stays & 24/7 trip support.',
  'Explore our {tour} from {city} with private vehicle transfers, comfortable hotels & easy customization for families, couples & groups.',
  'Travel on the {tour} from {city} ({state}) with inspected hotels, flexible pace & personalized assistance from {agency} on WhatsApp.',
  '{tour} package for guests from {city}. Seamless {airportCode} flight or {railway} arrival coordination, private cab & custom itinerary.',
  'Tailor-made {tour} departing {city}. Choose your hotel category, meal plan & travel dates with round-the-clock support from {agency}.',
];

const TOUR_INTRO_VARIANTS = [
  'Our {tour} ({duration}) is designed for travelers from {city} who want a smooth, end-to-end {destination} holiday without juggling bookings. Whether flying out of {airport} ({airportCode}) or starting via {railway}, {agency} aligns every hotel check-in, private cab pickup, and sightseeing stop around your schedule.',
  'Guests booking the {tour} from {city}, {state} enjoy handpicked stays, a dedicated private vehicle, and a relaxed day-wise itinerary covering top {destination} highlights. Request a personalized quotation to customize room categories, meal plans, and flight or train timing.',
  'If you are planning the {tour} departing from {city}, our travel specialists handle every detail—from arrival coordination linked with {airportCode} and {railway} to verified hotels and local ground assistance throughout your {duration} journey.',
  'Tailored for families, couples, and small groups in {city}, the {tour} combines comfortable stays, flexible sightseeing, and reliable chauffeur-driven transfers across {destination}. Share your dates on WhatsApp for a custom itinerary crafted by {agency}.',
  'Start your {destination} getaway right from {city} with the {tour} ({duration}). Timed smoothly around departures from {airport} ({airportCode}) and nearby rail or metro hubs ({railway}), every trip includes verified properties and 24/7 coordinator support.',
];

const TOUR_SUBTITLE_VARIANTS = [
  '{duration} curated itinerary with private cab, verified stays & custom quote for {city} travelers.',
  'Tailor-made {destination} holiday departing {city} — flights/rail coordinated & 24/7 support.',
  'Flexible family, honeymoon & group departures for {city}, {state} guests.',
  'Direct arrival pickup, inspected hotels & personalized {duration} sightseeing plan.',
];

export interface TourCityTemplateOptions extends CityLandingTemplateOptions {
  customTourLabel?: string;
  customTourSlugPrefix?: string;
}

export function generateUniqueTourSeoSnippetForCity(
  city: IndianMajorCity,
  tour: TourPackage,
  dest: DestinationMeta | null,
  agency = 'Holidays Hunt',
  variantOffset = 0,
  customTourLabel?: string
) {
  const tourLabel = buildTourDisplayLabel(tour, customTourLabel);
  const destLabel = dest ? buildDestinationDisplayLabel(dest) : (String(tour.destination || '').split(',')[0].trim() || 'Holiday');
  const durationLabel = tour.durationDays
    ? `${tour.durationNights || Math.max(0, Number(tour.durationDays) - 1)}N/${tour.durationDays}D`
    : 'Custom Duration';

  const seed = hashSeed(`${tour.slug || tour.id}::${city.slug}`) + Math.max(0, variantOffset);
  const vars = {
    tour: tourLabel,
    duration: durationLabel,
    destination: destLabel,
    city: city.name,
    state: city.state,
    region: city.region,
    bestSeason: dest?.bestSeason || 'year-round',
    airport: city.airportName,
    airportCode: city.airportCode,
    railway: city.railwayStations,
    price: '',
    agency,
  };

  const rawMetaTitle = applyCitySeoTemplate(
    TOUR_META_TITLE_VARIANTS[seed % TOUR_META_TITLE_VARIANTS.length],
    vars
  );
  const metaTitle = clampSeoLength(stripRatesFromText(rawMetaTitle), 62);

  const rawMetaDesc = applyCitySeoTemplate(
    TOUR_META_DESC_VARIANTS[(seed + 3) % TOUR_META_DESC_VARIANTS.length],
    vars
  );
  const metaDescription = clampSeoLength(stripRatesFromText(rawMetaDesc), 158);

  const tourHighlights = Array.isArray(tour.itinerary)
    ? tour.itinerary.map((d) => d.title).filter(Boolean).slice(0, 3)
    : [];
  const fallbackInclusions = Array.isArray(tour.inclusions) ? tour.inclusions.slice(0, 3) : [];
  const highlightItems = tourHighlights.length > 0 ? tourHighlights : fallbackInclusions;
  const highlightLine = highlightItems.length > 0
    ? ` Key highlights include ${highlightItems.join(', ')}.`
    : '';
  const overviewSnippet = (() => {
    if (!tour.overview) return '';
    const cleaned = String(tour.overview).replace(/\s+/g, ' ').trim();
    if (!cleaned) return '';
    const maxLen = 200;
    if (cleaned.length <= maxLen) {
      return ` ${cleaned.replace(/[.!?,;:\s]+$/, '')}.`;
    }
    const slice = cleaned.slice(0, maxLen);
    const lastSentenceEnd = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
    if (lastSentenceEnd >= 70) {
      return ` ${slice.slice(0, lastSentenceEnd + 1).trim()}`;
    }
    const lastSpace = slice.lastIndexOf(' ');
    const wordTrimmed = (lastSpace > 50 ? slice.slice(0, lastSpace) : slice).replace(/[.!?,;:\s]+$/, '');
    return ` ${wordTrimmed}…`;
  })();

  const introContent = stripRatesFromText(
    applyCitySeoTemplate(TOUR_INTRO_VARIANTS[(seed + 1) % TOUR_INTRO_VARIANTS.length], vars) +
      highlightLine +
      overviewSnippet
  );
  const subtitle = stripRatesFromText(
    applyCitySeoTemplate(TOUR_SUBTITLE_VARIANTS[(seed + 2) % TOUR_SUBTITLE_VARIANTS.length], vars)
  );
  const focusKeyword = `${tourLabel} from ${city.name}`.toLowerCase();
  const secondaryKeywords = [
    `${tourLabel} package from ${city.name}`,
    `${destLabel} tour from ${city.name}`,
    `${durationLabel} ${destLabel} itinerary`,
    city.isLocality ? `${destLabel} travel agent near ${city.name}` : `${destLabel} holiday package ex ${city.name}`,
    `custom ${destLabel} trip from ${city.name}`,
  ].join(', ');

  return {
    metaTitle,
    metaDescription,
    focusKeyword,
    secondaryKeywords,
    introContent,
    subtitle,
  };
}

export function generateTourCityLandingPageDraft(
  city: IndianMajorCity,
  tour: TourPackage,
  dest: DestinationMeta | null,
  options: TourCityTemplateOptions = {}
): CityLandingPage {
  const now = new Date().toISOString();
  const agency = options.agencyName?.trim() || 'Holidays Hunt';
  const useUnique = options.useUniqueVariations !== false;
  const tourLabel = buildTourDisplayLabel(tour, options.customTourLabel);
  const destLabel = dest
    ? buildDestinationDisplayLabel(dest)
    : (String(tour.destination || '').split(',')[0].trim() || 'Holiday');
  const durationLabel = tour.durationDays
    ? `${tour.durationNights || Math.max(0, Number(tour.durationDays) - 1)}N/${tour.durationDays}D`
    : 'Custom Duration';
  const slug = buildTourCityLandingPageSlug(city.slug, tour, options.customTourSlugPrefix);

  const vars = {
    tour: tourLabel,
    duration: durationLabel,
    destination: destLabel,
    city: city.name,
    state: city.state,
    region: city.region,
    bestSeason: dest?.bestSeason || 'year-round',
    airport: city.airportName,
    airportCode: city.airportCode,
    railway: city.railwayStations,
    price: '',
    agency,
  };

  const uniqueSeo = generateUniqueTourSeoSnippetForCity(
    city,
    tour,
    dest,
    agency,
    0,
    options.customTourLabel
  );

  const tourHasPackageWord = /\bpackages?\b/i.test(tourLabel);
  const defaultH1 = tourHasPackageWord
    ? `${tourLabel} from ${city.name}`
    : `${tourLabel} Package from ${city.name}`;
  const normalizedTitleTemplate =
    options.titleTemplate && tourHasPackageWord
      ? options.titleTemplate.replace(/\{tour\}\s+Packages?\b/gi, '{tour}')
      : options.titleTemplate;
  const title = normalizedTitleTemplate
    ? stripRatesFromText(applyCitySeoTemplate(normalizedTitleTemplate, vars))
    : defaultH1;

  const metaTitle =
    !useUnique && options.metaTitleTemplate
      ? clampSeoLength(stripRatesFromText(applyCitySeoTemplate(options.metaTitleTemplate, vars)), 60, ` | ${agency}`)
      : uniqueSeo.metaTitle;

  const metaDescription =
    !useUnique && options.metaDescriptionTemplate
      ? clampSeoLength(stripRatesFromText(applyCitySeoTemplate(options.metaDescriptionTemplate, vars)), 158)
      : uniqueSeo.metaDescription;

  const focusKeyword =
    !useUnique && options.focusKeywordTemplate
      ? applyCitySeoTemplate(options.focusKeywordTemplate, vars)
      : uniqueSeo.focusKeyword;

  const destAirport = dest?.guide?.nearestAirport || tour.startLocation || 'the destination airport';
  const destRail = dest?.guide?.nearestRailway || 'the nearest major railway junction';

  const howToReachByAir = `From ${city.name} (${city.state}), board direct or 1-stop flights via ${city.airportName} (${city.airportCode}) to ${destAirport}. ${agency} coordinates arrival pickups for your ${tourLabel} (${durationLabel}).`;
  const howToReachByTrain = `Travelers departing ${city.name} can connect through ${city.railwayStations} toward ${destRail}, with private station-to-hotel cab transfer included in your itinerary.`;
  const howToReachByRoad = `Local connectivity via ${city.highwayCorridor}. Private chauffeur-driven Sedan, Innova Crysta, or Tempo Traveller options can be customized for your group.`;

  const faqs: Array<{ question: string; answer: string }> = [
    {
      question: `What is covered in the ${tourLabel} package from ${city.name}?`,
      answer: `This ${durationLabel} itinerary includes curated sightseeing, private transfers, and verified hotel stays tailored for ${city.name} guests. Reach out to ${agency} for a personalized quote including optional flights from ${city.airportCode} or train tickets.`,
    },
    {
      question: `Can I customize the ${tourLabel} departing from ${city.name}?`,
      answer: `Yes. You can adjust travel dates, upgrade hotel star categories, customize meal plans (veg, Jain, or breakfast & dinner), choose your preferred cab type, or add extra nights for a relaxed pace.`,
    },
    {
      question: `How do travelers from ${city.name} reach ${destLabel} for this tour?`,
      answer: `You can fly from ${city.airportName} (${city.airportCode}) to ${destAirport} or use rail/metro connections via ${city.railwayStations}. Our local coordinator tracks your arrival for a smooth pickup.`,
    },
    {
      question: `Is the ${tourLabel} suitable for families, couples, and groups from ${city.name}?`,
      answer: `Yes. ${agency} configures rooms, sightseeing pace, and private vehicles specifically for families, honeymooners, senior citizens, and private groups departing ${city.name}.`,
    },
  ];

  const resolvedImage =
    options.ogImageOverride?.trim() ||
    tour.coverImage ||
    dest?.ogImage ||
    dest?.heroImage ||
    '';
  const canonicalUrl = `https://holidayshunt.com/${slug}`;

  return {
    id: `city-page-${slug}`,
    slug,
    pageType: 'tour-city',
    cityName: city.name,
    citySlug: city.slug,
    cityState: city.state,
    isLocality: city.isLocality,
    parentCity: city.parentCity,
    destinationSlug: dest?.slug,
    destinationName: destLabel,
    tourId: tour.id,
    tourSlug: tour.slug,
    tourTitle: tourLabel,
    tourDurationLabel: durationLabel,
    title,
    subtitle: uniqueSeo.subtitle,
    introContent: uniqueSeo.introContent,
    howToReachByAir,
    howToReachByTrain,
    howToReachByRoad,
    bestTimeTip: tour.bestTimeToVisit || dest?.bestSeason || 'Year-round customizable departures',
    heroImage: resolvedImage,
    faqs,
    status: options.status || 'published',
    seo: {
      focusKeyword,
      secondaryKeywords: uniqueSeo.secondaryKeywords,
      metaTitle,
      metaDescription,
      ogTitle: metaTitle,
      ogDescription: metaDescription,
      ogImage: resolvedImage,
      canonicalUrl,
      noIndex: false,
    },
    createdAt: now,
    updatedAt: now,
  };
}

export function createCustomIndianCity(name: string, state = 'India', airportCode = '', railwayStations = ''): IndianMajorCity {
  const cleanName = name.trim();
  const slug = slugifyCitySegment(cleanName);
  return {
    name: cleanName,
    slug,
    state: state.trim() || 'India',
    region: 'North',
    tier: 'major',
    airportName: airportCode.trim()
      ? `${cleanName} Airport`
      : `Nearest Domestic Airport serving ${cleanName}`,
    airportCode: airportCode.trim().toUpperCase() || cleanName.slice(0, 3).toUpperCase(),
    railwayStations: railwayStations.trim() || `${cleanName} Junction Railway Station`,
    highwayCorridor: `National Highway network connecting ${cleanName}`,
  };
}
