import { DestinationMeta, matchPackageToDestination } from './destinationsData';
import { TourPackage } from '../types/tour';
import { CityLandingPage } from '../types/cms';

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
}

export const INDIAN_MAJOR_CITIES: IndianMajorCity[] = [
  {
    name: 'Kolkata',
    slug: 'kolkata',
    state: 'West Bengal',
    region: 'East',
    tier: 'metro',
    airportName: 'Netaji Subhas Chandra Bose International Airport',
    airportCode: 'CCU',
    railwayStations: 'Howrah (HWH), Sealdah (SDAH) & Kolkata Terminal (KOAA)',
    highwayCorridor: 'NH-19 Grand Trunk Corridor via Patna, Varanasi & Delhi',
  },
  {
    name: 'Delhi',
    slug: 'delhi',
    state: 'Delhi NCR',
    region: 'North',
    tier: 'metro',
    airportName: 'Indira Gandhi International Airport',
    airportCode: 'DEL',
    railwayStations: 'New Delhi (NDLS), Old Delhi (DLI) & Hazrat Nizamuddin (NZM)',
    highwayCorridor: 'NH-44 North-South Expressway via Ambala & Pathankot',
  },
  {
    name: 'Mumbai',
    slug: 'mumbai',
    state: 'Maharashtra',
    region: 'West',
    tier: 'metro',
    airportName: 'Chhatrapati Shivaji Maharaj International Airport',
    airportCode: 'BOM',
    railwayStations: 'Mumbai Central (MMCT), Bandra Terminus (BDTS) & CSMT',
    highwayCorridor: 'Western Express & NH-48 corridor via Vadodara & Udaipur',
  },
  {
    name: 'Bengaluru',
    slug: 'bengaluru',
    state: 'Karnataka',
    region: 'South',
    tier: 'metro',
    airportName: 'Kempegowda International Airport',
    airportCode: 'BLR',
    railwayStations: 'KSR Bengaluru City (SBC) & Yesvantpur (YPR)',
    highwayCorridor: 'NH-44 North-Bound Expressway corridor',
  },
  {
    name: 'Chennai',
    slug: 'chennai',
    state: 'Tamil Nadu',
    region: 'South',
    tier: 'metro',
    airportName: 'Chennai International Airport',
    airportCode: 'MAA',
    railwayStations: 'MGR Chennai Central (MAS) & Chennai Egmore (MS)',
    highwayCorridor: 'NH-16 & NH-44 National Highway network',
  },
  {
    name: 'Hyderabad',
    slug: 'hyderabad',
    state: 'Telangana',
    region: 'South',
    tier: 'metro',
    airportName: 'Rajiv Gandhi International Airport',
    airportCode: 'HYD',
    railwayStations: 'Secunderabad (SC), Hyderabad Deccan (HYB) & Kacheguda (KCG)',
    highwayCorridor: 'NH-44 Central-North Express Corridor via Nagpur',
  },
  {
    name: 'Pune',
    slug: 'pune',
    state: 'Maharashtra',
    region: 'West',
    tier: 'metro',
    airportName: 'Pune International Airport',
    airportCode: 'PNQ',
    railwayStations: 'Pune Junction (PUNE)',
    highwayCorridor: 'Mumbai-Pune Expressway & NH-48 corridor',
  },
  {
    name: 'Ahmedabad',
    slug: 'ahmedabad',
    state: 'Gujarat',
    region: 'West',
    tier: 'metro',
    airportName: 'Sardar Vallabhbhai Patel International Airport',
    airportCode: 'AMD',
    railwayStations: 'Ahmedabad Junction / Kalupur (ADI) & Sabarmati (SBI)',
    highwayCorridor: 'NH-48 & Amritsar-Jamnagar Expressway corridor',
  },
  {
    name: 'Jaipur',
    slug: 'jaipur',
    state: 'Rajasthan',
    region: 'North',
    tier: 'metro',
    airportName: 'Jaipur International Airport',
    airportCode: 'JAI',
    railwayStations: 'Jaipur Junction (JP) & Durgapura (DPA)',
    highwayCorridor: 'Delhi-Mumbai Expressway & NH-48 link',
  },
  {
    name: 'Chandigarh',
    slug: 'chandigarh',
    state: 'Chandigarh & Punjab',
    region: 'North',
    tier: 'metro',
    airportName: 'Shaheed Bhagat Singh International Airport',
    airportCode: 'IXC',
    railwayStations: 'Chandigarh Junction (CDG) & Ambala Cantt (UMB)',
    highwayCorridor: 'NH-5 Himalayan Highway & NH-44 via Jalandhar',
  },
  {
    name: 'Lucknow',
    slug: 'lucknow',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Chaudhary Charan Singh International Airport',
    airportCode: 'LKO',
    railwayStations: 'Lucknow Charbagh (LKO / LJN)',
    highwayCorridor: 'Agra-Lucknow & Yamuna Expressway via Delhi',
  },
  {
    name: 'Surat',
    slug: 'surat',
    state: 'Gujarat',
    region: 'West',
    tier: 'major',
    airportName: 'Surat International Airport',
    airportCode: 'STV',
    railwayStations: 'Surat Railway Station (ST)',
    highwayCorridor: 'NH-48 Western Corridor',
  },
  {
    name: 'Nagpur',
    slug: 'nagpur',
    state: 'Maharashtra',
    region: 'Central',
    tier: 'major',
    airportName: 'Dr. Babasaheb Ambedkar International Airport',
    airportCode: 'NAG',
    railwayStations: 'Nagpur Junction (NGP)',
    highwayCorridor: 'NH-44 Zero-Mile North-South Corridor',
  },
  {
    name: 'Indore',
    slug: 'indore',
    state: 'Madhya Pradesh',
    region: 'Central',
    tier: 'major',
    airportName: 'Devi Ahilyabai Holkar International Airport',
    airportCode: 'IDR',
    railwayStations: 'Indore Junction (INDB)',
    highwayCorridor: 'NH-52 Central India Corridor via Kota & Jaipur',
  },
  {
    name: 'Bhopal',
    slug: 'bhopal',
    state: 'Madhya Pradesh',
    region: 'Central',
    tier: 'major',
    airportName: 'Raja Bhoj International Airport',
    airportCode: 'BHO',
    railwayStations: 'Rani Kamalapati (RKMP) & Bhopal Junction (BPL)',
    highwayCorridor: 'NH-46 & NH-44 corridor via Jhansi & Delhi',
  },
  {
    name: 'Patna',
    slug: 'patna',
    state: 'Bihar',
    region: 'East',
    tier: 'major',
    airportName: 'Jay Prakash Narayan International Airport',
    airportCode: 'PAT',
    railwayStations: 'Patna Junction (PNBE) & Rajendra Nagar (RJPB)',
    highwayCorridor: 'NH-19 & Purvanchal-Lucknow Expressway',
  },
  {
    name: 'Bhubaneswar',
    slug: 'bhubaneswar',
    state: 'Odisha',
    region: 'East',
    tier: 'major',
    airportName: 'Biju Patnaik International Airport',
    airportCode: 'BBI',
    railwayStations: 'Bhubaneswar Railway Station (BBS)',
    highwayCorridor: 'NH-16 Eastern Coastal Corridor',
  },
  {
    name: 'Guwahati',
    slug: 'guwahati',
    state: 'Assam',
    region: 'North-East',
    tier: 'major',
    airportName: 'Lokpriya Gopinath Bordoloi International Airport',
    airportCode: 'GAU',
    railwayStations: 'Guwahati (GHY) & Kamakhya Junction (KYQ)',
    highwayCorridor: 'NH-27 East-West Highway Corridor',
  },
  {
    name: 'Kochi',
    slug: 'kochi',
    state: 'Kerala',
    region: 'South',
    tier: 'major',
    airportName: 'Cochin International Airport',
    airportCode: 'COK',
    railwayStations: 'Ernakulam Junction (ERS) & Ernakulam Town (ERN)',
    highwayCorridor: 'NH-66 & NH-544 Southern Corridor',
  },
  {
    name: 'Thiruvananthapuram',
    slug: 'thiruvananthapuram',
    state: 'Kerala',
    region: 'South',
    tier: 'major',
    airportName: 'Thiruvananthapuram International Airport',
    airportCode: 'TRV',
    railwayStations: 'Thiruvananthapuram Central (TVC)',
    highwayCorridor: 'NH-66 coastal corridor',
  },
  {
    name: 'Coimbatore',
    slug: 'coimbatore',
    state: 'Tamil Nadu',
    region: 'South',
    tier: 'major',
    airportName: 'Coimbatore International Airport',
    airportCode: 'CJB',
    railwayStations: 'Coimbatore Junction (CBE)',
    highwayCorridor: 'NH-544 & NH-44 corridor',
  },
  {
    name: 'Visakhapatnam',
    slug: 'visakhapatnam',
    state: 'Andhra Pradesh',
    region: 'South',
    tier: 'major',
    airportName: 'Visakhapatnam International Airport',
    airportCode: 'VTZ',
    railwayStations: 'Visakhapatnam Junction (VSKP)',
    highwayCorridor: 'NH-16 East Coast Corridor',
  },
  {
    name: 'Vadodara',
    slug: 'vadodara',
    state: 'Gujarat',
    region: 'West',
    tier: 'major',
    airportName: 'Vadodara Airport',
    airportCode: 'BDQ',
    railwayStations: 'Vadodara Junction (BRC)',
    highwayCorridor: 'Delhi-Mumbai Expressway & NH-48',
  },
  {
    name: 'Rajkot',
    slug: 'rajkot',
    state: 'Gujarat',
    region: 'West',
    tier: 'major',
    airportName: 'Rajkot International Airport',
    airportCode: 'HSR',
    railwayStations: 'Rajkot Junction (RJT)',
    highwayCorridor: 'NH-27 Saurashtra-North Link',
  },
  {
    name: 'Amritsar',
    slug: 'amritsar',
    state: 'Punjab',
    region: 'North',
    tier: 'major',
    airportName: 'Sri Guru Ram Dass Jee International Airport',
    airportCode: 'ATQ',
    railwayStations: 'Amritsar Junction (ASR)',
    highwayCorridor: 'NH-54 & NH-44 Pathankot-Jammu Expressway',
  },
  {
    name: 'Ludhiana',
    slug: 'ludhiana',
    state: 'Punjab',
    region: 'North',
    tier: 'major',
    airportName: 'Chandigarh / Sahnewal Airport',
    airportCode: 'LUH',
    railwayStations: 'Ludhiana Junction (LDH)',
    highwayCorridor: 'NH-44 Grand Trunk Road',
  },
  {
    name: 'Jalandhar',
    slug: 'jalandhar',
    state: 'Punjab',
    region: 'North',
    tier: 'major',
    airportName: 'Adampur / Sri Guru Ram Dass Jee Airport',
    airportCode: 'AIP',
    railwayStations: 'Jalandhar City (JUC) & Jalandhar Cantt (JRC)',
    highwayCorridor: 'NH-44 Direct Jammu-Pathankot Corridor',
  },
  {
    name: 'Dehradun',
    slug: 'dehradun',
    state: 'Uttarakhand',
    region: 'North',
    tier: 'major',
    airportName: 'Jolly Grant Airport',
    airportCode: 'DED',
    railwayStations: 'Dehradun Terminal (DDN) & Haridwar (HW)',
    highwayCorridor: 'Delhi-Dehradun Expressway & NH-7',
  },
  {
    name: 'Varanasi',
    slug: 'varanasi',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Lal Bahadur Shastri International Airport',
    airportCode: 'VNS',
    railwayStations: 'Varanasi Junction (BSB) & Banaras (BSBS)',
    highwayCorridor: 'NH-19 & Purvanchal Expressway',
  },
  {
    name: 'Kanpur',
    slug: 'kanpur',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Kanpur Airport / Lucknow Airport',
    airportCode: 'KNU',
    railwayStations: 'Kanpur Central (CNB)',
    highwayCorridor: 'NH-19 & Agra-Lucknow Expressway',
  },
  {
    name: 'Agra',
    slug: 'agra',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Agra Airport / IGI Delhi',
    airportCode: 'AGR',
    railwayStations: 'Agra Cantt (AGC) & Raja Ki Mandi (RKM)',
    highwayCorridor: 'Yamuna Expressway & NH-44',
  },
  {
    name: 'Ranchi',
    slug: 'ranchi',
    state: 'Jharkhand',
    region: 'East',
    tier: 'major',
    airportName: 'Birsa Munda Airport',
    airportCode: 'IXR',
    railwayStations: 'Ranchi Junction (RNC) & Hatia (HTE)',
    highwayCorridor: 'NH-19 & Ranchi-Varanasi Corridor',
  },
  {
    name: 'Raipur',
    slug: 'raipur',
    state: 'Chhattisgarh',
    region: 'Central',
    tier: 'major',
    airportName: 'Swami Vivekananda Airport',
    airportCode: 'RPR',
    railwayStations: 'Raipur Junction (R)',
    highwayCorridor: 'NH-53 & NH-30 Central Corridor',
  },
  {
    name: 'Udaipur',
    slug: 'udaipur',
    state: 'Rajasthan',
    region: 'West',
    tier: 'major',
    airportName: 'Maharana Pratap Airport',
    airportCode: 'UDR',
    railwayStations: 'Udaipur City (UDZ)',
    highwayCorridor: 'NH-48 & NH-58 corridor',
  },
  {
    name: 'Jodhpur',
    slug: 'jodhpur',
    state: 'Rajasthan',
    region: 'West',
    tier: 'major',
    airportName: 'Jodhpur Airport',
    airportCode: 'JDH',
    railwayStations: 'Jodhpur Junction (JU)',
    highwayCorridor: 'NH-62 & Amritsar-Jamnagar Expressway',
  },
  {
    name: 'Siliguri',
    slug: 'siliguri',
    state: 'West Bengal',
    region: 'East',
    tier: 'major',
    airportName: 'Bagdogra International Airport',
    airportCode: 'IXB',
    railwayStations: 'New Jalpaiguri Junction (NJP) & Siliguri Junction (SGUJ)',
    highwayCorridor: 'NH-27 East-West Corridor',
  },
  {
    name: 'Gurugram',
    slug: 'gurugram',
    state: 'Haryana',
    region: 'North',
    tier: 'major',
    airportName: 'Indira Gandhi International Airport',
    airportCode: 'DEL',
    railwayStations: 'Gurgaon (GGN) & New Delhi (NDLS)',
    highwayCorridor: 'Dwarka Expressway, NH-48 & NH-44 North Corridor',
  },
  {
    name: 'Noida',
    slug: 'noida',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Indira Gandhi International Airport / Noida Intl',
    airportCode: 'DEL',
    railwayStations: 'Anand Vihar Terminal (ANVT) & Ghaziabad (GZB)',
    highwayCorridor: 'Yamuna Expressway, Eastern Peripheral & NH-44',
  },
  {
    name: 'Meerut',
    slug: 'meerut',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Indira Gandhi International Airport / Hindon',
    airportCode: 'DEL',
    railwayStations: 'Meerut City Junction (MTC) & Meerut Cantt (MUT)',
    highwayCorridor: 'Delhi-Meerut Expressway & NH-334',
  },
  {
    name: 'Prayagraj',
    slug: 'prayagraj',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Prayagraj Airport',
    airportCode: 'IXD',
    railwayStations: 'Prayagraj Junction (PRYJ) & Subedarganj (SFG)',
    highwayCorridor: 'NH-19 Grand Trunk & Ganga Expressway',
  },
  {
    name: 'Gorakhpur',
    slug: 'gorakhpur',
    state: 'Uttar Pradesh',
    region: 'North',
    tier: 'major',
    airportName: 'Mahayogi Gorakhnath Airport',
    airportCode: 'GOP',
    railwayStations: 'Gorakhpur Junction (GKP)',
    highwayCorridor: 'NH-27 & Purvanchal Link Expressway',
  },
  {
    name: 'Jammu',
    slug: 'jammu',
    state: 'Jammu & Kashmir',
    region: 'North',
    tier: 'major',
    airportName: 'Jammu Civil Enclave Airport',
    airportCode: 'IXJ',
    railwayStations: 'Jammu Tawi (JAT) & Shri Mata Vaishno Devi Katra (SVDK)',
    highwayCorridor: 'NH-44 Jammu-Srinagar National Highway',
  },
  {
    name: 'Haridwar',
    slug: 'haridwar',
    state: 'Uttarakhand',
    region: 'North',
    tier: 'major',
    airportName: 'Jolly Grant Airport Dehradun',
    airportCode: 'DED',
    railwayStations: 'Haridwar Junction (HW) & Yog Nagari Rishikesh (YNRK)',
    highwayCorridor: 'NH-334 & Delhi-Haridwar-Dehradun Expressway',
  },
  {
    name: 'Kota',
    slug: 'kota',
    state: 'Rajasthan',
    region: 'North',
    tier: 'major',
    airportName: 'Jaipur International Airport',
    airportCode: 'JAI',
    railwayStations: 'Kota Junction (KOTA)',
    highwayCorridor: 'Delhi-Mumbai Expressway & NH-52',
  },
  {
    name: 'Ajmer',
    slug: 'ajmer',
    state: 'Rajasthan',
    region: 'North',
    tier: 'major',
    airportName: 'Kishangarh Airport',
    airportCode: 'KQH',
    railwayStations: 'Ajmer Junction (AII)',
    highwayCorridor: 'NH-48 & NH-58 Corridor',
  },
  {
    name: 'Thane',
    slug: 'thane',
    state: 'Maharashtra',
    region: 'West',
    tier: 'major',
    airportName: 'Chhatrapati Shivaji Maharaj International Airport',
    airportCode: 'BOM',
    railwayStations: 'Thane Junction (TNA) & Kalyan Junction (KYN)',
    highwayCorridor: 'Eastern Express Highway & Samruddhi Mahamarg',
  },
  {
    name: 'Nashik',
    slug: 'nashik',
    state: 'Maharashtra',
    region: 'West',
    tier: 'major',
    airportName: 'Ozar Nashik Airport',
    airportCode: 'ISK',
    railwayStations: 'Nashik Road (NK)',
    highwayCorridor: 'NH-60 & Mumbai-Nagpur Samruddhi Expressway',
  },
  {
    name: 'Aurangabad',
    slug: 'aurangabad',
    state: 'Maharashtra',
    region: 'West',
    tier: 'major',
    airportName: 'Chhatrapati Sambhajinagar Airport',
    airportCode: 'IXU',
    railwayStations: 'Aurangabad Railway Station (AWB)',
    highwayCorridor: 'Samruddhi Mahamarg & NH-52',
  },
  {
    name: 'Kolhapur',
    slug: 'kolhapur',
    state: 'Maharashtra',
    region: 'West',
    tier: 'major',
    airportName: 'Kolhapur Airport',
    airportCode: 'KLH',
    railwayStations: 'CSMT Kolhapur (KOP)',
    highwayCorridor: 'NH-48 Pune-Bengaluru Highway',
  },
  {
    name: 'Goa',
    slug: 'goa',
    state: 'Goa',
    region: 'West',
    tier: 'major',
    airportName: 'Manohar International (GOX) & Dabolim (GOI)',
    airportCode: 'GOI',
    railwayStations: 'Madgaon Junction (MAO), Thivim (THVM) & Vasco (VSG)',
    highwayCorridor: 'NH-66 Konkan Coastal Highway',
  },
  {
    name: 'Gwalior',
    slug: 'gwalior',
    state: 'Madhya Pradesh',
    region: 'Central',
    tier: 'major',
    airportName: 'Rajmata Vijaya Raje Scindia Airport',
    airportCode: 'GWL',
    railwayStations: 'Gwalior Junction (GWL)',
    highwayCorridor: 'NH-44 Agra-Gwalior North-South Corridor',
  },
  {
    name: 'Jabalpur',
    slug: 'jabalpur',
    state: 'Madhya Pradesh',
    region: 'Central',
    tier: 'major',
    airportName: 'Dumna Jabalpur Airport',
    airportCode: 'JLR',
    railwayStations: 'Jabalpur Junction (JBP) & Madan Mahal (MML)',
    highwayCorridor: 'NH-30 & NH-45 Central India Corridor',
  },
  {
    name: 'Ujjain',
    slug: 'ujjain',
    state: 'Madhya Pradesh',
    region: 'Central',
    tier: 'major',
    airportName: 'Devi Ahilyabai Holkar International Airport',
    airportCode: 'IDR',
    railwayStations: 'Ujjain Junction (UJN)',
    highwayCorridor: 'NH-52 & Delhi-Mumbai Corridor',
  },
  {
    name: 'Bilaspur',
    slug: 'bilaspur',
    state: 'Chhattisgarh',
    region: 'Central',
    tier: 'major',
    airportName: 'Bilasa Devi Kevat Airport / Raipur',
    airportCode: 'PAB',
    railwayStations: 'Bilaspur Junction (BSP)',
    highwayCorridor: 'NH-130 & NH-49 Central Corridor',
  },
  {
    name: 'Jamshedpur',
    slug: 'jamshedpur',
    state: 'Jharkhand',
    region: 'East',
    tier: 'major',
    airportName: 'Birsa Munda Airport Ranchi / Sonari',
    airportCode: 'IXW',
    railwayStations: 'Tatanagar Junction (TATA)',
    highwayCorridor: 'NH-18 & NH-33 Eastern Corridor',
  },
  {
    name: 'Dhanbad',
    slug: 'dhanbad',
    state: 'Jharkhand',
    region: 'East',
    tier: 'major',
    airportName: 'Kazi Nazrul Islam / Birsa Munda Airport',
    airportCode: 'RDP',
    railwayStations: 'Dhanbad Junction (DHN)',
    highwayCorridor: 'NH-19 Grand Trunk Road',
  },
  {
    name: 'Asansol',
    slug: 'asansol',
    state: 'West Bengal',
    region: 'East',
    tier: 'major',
    airportName: 'Kazi Nazrul Islam Airport Andal',
    airportCode: 'RDP',
    railwayStations: 'Asansol Junction (ASN) & Durgapur (DGR)',
    highwayCorridor: 'NH-19 Grand Trunk Corridor',
  },
  {
    name: 'Cuttack',
    slug: 'cuttack',
    state: 'Odisha',
    region: 'East',
    tier: 'major',
    airportName: 'Biju Patnaik International Airport Bhubaneswar',
    airportCode: 'BBI',
    railwayStations: 'Cuttack Junction (CTC)',
    highwayCorridor: 'NH-16 Golden Quadrilateral East Coast',
  },
  {
    name: 'Madurai',
    slug: 'madurai',
    state: 'Tamil Nadu',
    region: 'South',
    tier: 'major',
    airportName: 'Madurai International Airport',
    airportCode: 'IXM',
    railwayStations: 'Madurai Junction (MDU)',
    highwayCorridor: 'NH-44 Kanyakumari-Kashmir Corridor',
  },
  {
    name: 'Tiruchirappalli',
    slug: 'tiruchirappalli',
    state: 'Tamil Nadu',
    region: 'South',
    tier: 'major',
    airportName: 'Tiruchirappalli International Airport',
    airportCode: 'TRZ',
    railwayStations: 'Tiruchirappalli Junction (TPJ)',
    highwayCorridor: 'NH-38 & NH-83 Southern Network',
  },
  {
    name: 'Mysuru',
    slug: 'mysuru',
    state: 'Karnataka',
    region: 'South',
    tier: 'major',
    airportName: 'Mysore Airport / Kempegowda Intl BLR',
    airportCode: 'MYQ',
    railwayStations: 'Mysuru Junction (MYS)',
    highwayCorridor: 'Bengaluru-Mysuru Expressway (NH-275)',
  },
  {
    name: 'Mangaluru',
    slug: 'mangaluru',
    state: 'Karnataka',
    region: 'South',
    tier: 'major',
    airportName: 'Mangaluru International Airport',
    airportCode: 'IXE',
    railwayStations: 'Mangaluru Central (MAQ) & Junction (MAJN)',
    highwayCorridor: 'NH-66 & NH-75 Coastal Corridor',
  },
  {
    name: 'Vijayawada',
    slug: 'vijayawada',
    state: 'Andhra Pradesh',
    region: 'South',
    tier: 'major',
    airportName: 'Vijayawada International Airport',
    airportCode: 'VGA',
    railwayStations: 'Vijayawada Junction (BZA)',
    highwayCorridor: 'NH-16 & NH-65 East Coast Corridor',
  },
  {
    name: 'Tirupati',
    slug: 'tirupati',
    state: 'Andhra Pradesh',
    region: 'South',
    tier: 'major',
    airportName: 'Tirupati International Airport',
    airportCode: 'TIR',
    railwayStations: 'Tirupati Main (TPTY) & Renigunta (RU)',
    highwayCorridor: 'NH-71 & NH-140 Southern Pilgrim Corridor',
  },
  {
    name: 'Kozhikode',
    slug: 'kozhikode',
    state: 'Kerala',
    region: 'South',
    tier: 'major',
    airportName: 'Calicut International Airport',
    airportCode: 'CCJ',
    railwayStations: 'Kozhikode Railway Station (CLT)',
    highwayCorridor: 'NH-66 Malabar Coastal Highway',
  },
  {
    name: 'Silchar',
    slug: 'silchar',
    state: 'Assam',
    region: 'North-East',
    tier: 'major',
    airportName: 'Silchar Airport',
    airportCode: 'IXS',
    railwayStations: 'Silchar Railway Station (SCL)',
    highwayCorridor: 'NH-27 Barak Valley East-West Corridor',
  },
  {
    name: 'Imphal',
    slug: 'imphal',
    state: 'Manipur',
    region: 'North-East',
    tier: 'major',
    airportName: 'Bir Tikendrajit International Airport',
    airportCode: 'IMF',
    railwayStations: 'Guwahati (GHY) / Dimapur (DMV) Railhead',
    highwayCorridor: 'NH-2 & NH-37 North-East Corridor',
  },
  {
    name: 'Agartala',
    slug: 'agartala',
    state: 'Tripura',
    region: 'North-East',
    tier: 'major',
    airportName: 'Maharaja Bir Bikram Airport',
    airportCode: 'IXA',
    railwayStations: 'Agartala Railway Station (AGTL)',
    highwayCorridor: 'NH-8 North-East Corridor via Guwahati',
  },
  {
    name: 'Shillong',
    slug: 'shillong',
    state: 'Meghalaya',
    region: 'North-East',
    tier: 'major',
    airportName: 'Shillong Umroi (SHL) / Guwahati (GAU)',
    airportCode: 'SHL',
    railwayStations: 'Guwahati Junction (GHY)',
    highwayCorridor: 'NH-6 & NH-27 Khasi Hills Corridor',
  },
];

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
  }
): string {
  return String(template || '')
    .replace(/\{destination\}/gi, vars.destination)
    .replace(/\{city\}/gi, vars.city)
    .replace(/\{state\}/gi, vars.state)
    .replace(/\{airport\}/gi, vars.airport)
    .replace(/\{airportCode\}/gi, vars.airportCode)
    .replace(/\{railway\}/gi, vars.railway)
    .replace(/\{price\}/gi, vars.price)
    .replace(/\{agency\}/gi, vars.agency)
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

export interface CityLandingTemplateOptions {
  titleTemplate?: string;
  metaTitleTemplate?: string;
  metaDescriptionTemplate?: string;
  focusKeywordTemplate?: string;
  ogImageOverride?: string;
  status?: 'published' | 'draft';
  agencyName?: string;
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

export function generateCityLandingPageDraft(
  city: IndianMajorCity,
  dest: DestinationMeta | null,
  packages: TourPackage[],
  options: CityLandingTemplateOptions = {}
): CityLandingPage {
  const now = new Date().toISOString();
  const agency = options.agencyName?.trim() || 'Holidays Hunt';
  const pageType: CityLandingPage['pageType'] = dest ? 'destination-city' : 'city-hub';
  const destLabel = dest ? buildDestinationDisplayLabel(dest) : 'India & Pilgrimage';
  const startingPriceNum = computeStartingPriceForCityPage(dest, packages);
  const priceText = `Rs. ${startingPriceNum.toLocaleString('en-IN')}`;
  const slug = buildCityLandingPageSlug(city.slug, dest?.slug);

  const vars = {
    destination: destLabel,
    city: city.name,
    state: city.state,
    airport: city.airportName,
    airportCode: city.airportCode,
    railway: city.railwayStations,
    price: priceText,
    agency,
  };

  const defaultH1 = dest
    ? `${destLabel} Tour Packages from ${city.name}`
    : `Holiday & Pilgrimage Tour Packages from ${city.name}`;

  const title = options.titleTemplate
    ? applyCitySeoTemplate(options.titleTemplate, vars)
    : defaultH1;

  const subtitle = dest
    ? `Customized ${destLabel} itineraries departing from ${city.name} with verified hotels, private chauffeur transfers & 24/7 assistance.`
    : `Handpicked Kashmir, Vaishno Devi, Himachal & All-India tour packages starting from ${city.name} with verified stays & private cabs.`;

  const destAirport = dest?.guide?.nearestAirport || 'nearest destination airport';
  const destRail = dest?.guide?.nearestRailway || 'nearest major railway junction';

  const howToReachByAir = dest
    ? `Travelers from ${city.name} can board direct or convenient 1-stop flights from ${city.airportName} (${city.airportCode}) to ${destAirport}. Our private cab driver greets you right outside the arrival terminal for a seamless transfer.`
    : `Fly smoothly from ${city.airportName} (${city.airportCode}) in ${city.name} to Srinagar (SXR), Jammu (IXJ), Chandigarh (IXC), Dehradun (DED), or Delhi (DEL). Our ground fleet handles airport pickup and hotel drop.`;

  const howToReachByTrain = dest
    ? `You can take overnight express or superfast trains from ${city.railwayStations} to ${destRail}. ${agency} coordinates early-morning station pickup and hotel check-in support.`
    : `Major superfast trains depart regularly from ${city.railwayStations} connecting ${city.name} with Jammu Tawi, Katra (SVDK), Chandigarh, Delhi, and Haridwar for smooth rail-to-road yatra transfers.`;

  const howToReachByRoad = `Via ${city.highwayCorridor} with customized private Sedan, Innova Crysta, or Tempo Traveller fleet support on arrival.`;

  const introContent = dest
    ? `Planning a ${destLabel} holiday from ${city.name} (${city.state})? ${agency} offers customized family tours, honeymoon itineraries, and sacred pilgrimage packages specially timed for travelers flying out of ${city.airportCode} or arriving via ${city.railwayStations}. Compare verified stays, private vehicle options, and day-wise sightseeing plans below—or request an instant custom quote tailored for your dates from ${city.name}.`
    : `Looking for trusted holiday or pilgrimage packages from ${city.name}? Explore our verified destination circuits across Jammu & Kashmir, Mata Vaishno Devi, Himachal Pradesh, Ladakh, and North India. Every package can be tailored around your flight timings from ${city.airportName} (${city.airportCode}) or train schedule from ${city.railwayStations}.`;

  const defaultMetaTitleTpl = dest
    ? `{destination} Tour Packages from {city} | {agency}`
    : `Tour Packages from {city} | {agency}`;
  const rawMetaTitle = applyCitySeoTemplate(options.metaTitleTemplate || defaultMetaTitleTpl, vars);
  const metaTitle = clampSeoLength(rawMetaTitle, 60, ` | ${agency}`);

  const defaultMetaDescTpl = dest
    ? `Book {destination} tour packages from {city} starting {price}. Flights from {airportCode}, trains, verified hotels & private cab with {agency}.`
    : `Book customized India tour packages from {city} starting {price}. Verified hotels, private cab transfers & 24/7 support by {agency}.`;
  const rawMetaDesc = applyCitySeoTemplate(options.metaDescriptionTemplate || defaultMetaDescTpl, vars);
  const metaDescription = clampSeoLength(rawMetaDesc, 155);

  const defaultFocusKwTpl = dest
    ? `{destination} tour from {city}`
    : `tour packages from {city}`;
  const focusKeyword = applyCitySeoTemplate(options.focusKeywordTemplate || defaultFocusKwTpl, vars);

  const secondaryKeywords = dest
    ? [
        `${destLabel} tour packages from ${city.name}`,
        `${destLabel} trip from ${city.name}`,
        `${destLabel} package from ${city.name} price`,
        `${city.name} to ${destLabel} by flight`,
        `${city.name} to ${destLabel} by train`,
        agency,
      ].join(', ')
    : [
        `tour packages from ${city.name}`,
        `kashmir tour from ${city.name}`,
        `vaishno devi tour from ${city.name}`,
        `family holiday from ${city.name}`,
        agency,
      ].join(', ');

  const faqs: Array<{ question: string; answer: string }> = dest
    ? [
        {
          question: `What is the starting price of a ${destLabel} tour package from ${city.name}?`,
          answer: `Land packages for ${destLabel} start around ${priceText} per person (excluding airfare/train tickets from ${city.name}), covering verified hotel stays, private cab transfers, and daily sightseeing. Exact pricing depends on hotel category (Budget, 3-Star, 4-Star, or 5-Star) and travel dates.`,
        },
        {
          question: `How can I travel from ${city.name} to ${destLabel}?`,
          answer: `You can fly from ${city.airportName} (${city.airportCode}) to ${destAirport} or board superfast trains from ${city.railwayStations} to ${destRail}. Our representative receives you on arrival with a private vehicle.`,
        },
        {
          question: `Can ${agency} book flights or customize the itinerary for ${city.name} travelers?`,
          answer: `Yes! Share your departure dates from ${city.name} and group size. We tailor hotel check-ins, meal preferences (including pure veg / Jain), and arrival transfers to match your ${city.airportCode} flight or train timing.`,
        },
      ]
    : [
        {
          question: `Which destinations are most popular for travelers booking from ${city.name}?`,
          answer: `Travelers from ${city.name} frequently book Kashmir Valley, Mata Vaishno Devi (Katra), Himachal Devi Darshan, Ladakh, and Amritsar circuits with private cabs and verified stays.`,
        },
        {
          question: `Are flights or trains from ${city.name} included in package prices?`,
          answer: `Shown prices cover ground packages (hotels, private cab, sightseeing, and meals as specified). Airfare from ${city.airportCode} or rail tickets from ${city.railwayStations} can be added on actual fare upon request.`,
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
