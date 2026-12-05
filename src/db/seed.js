const STATIONS = [
  { code: 'NDLS', name: 'New Delhi', city: 'New Delhi', state: 'Delhi', lat: 28.6419, lng: 77.2219, platforms: 16 },
  { code: 'NZM', name: 'Hazrat Nizamuddin', city: 'New Delhi', state: 'Delhi', lat: 28.5880, lng: 77.2517, platforms: 9 },
  { code: 'MTJ', name: 'Mathura Jn', city: 'Mathura', state: 'Uttar Pradesh', lat: 27.4799, lng: 77.6737, platforms: 10 },
  { code: 'AGC', name: 'Agra Cantt', city: 'Agra', state: 'Uttar Pradesh', lat: 27.1578, lng: 77.9896, platforms: 6 },
  { code: 'GWL', name: 'Gwalior Jn', city: 'Gwalior', state: 'Madhya Pradesh', lat: 26.2183, lng: 78.1828, platforms: 4 },
  { code: 'VGLJ', name: 'Virangana Lakshmibai Jhansi', city: 'Jhansi', state: 'Uttar Pradesh', lat: 25.4484, lng: 78.5542, platforms: 8 },
  { code: 'BPL', name: 'Bhopal Jn', city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2689, lng: 77.4126, platforms: 6 },
  { code: 'ET', name: 'Itarsi Jn', city: 'Itarsi', state: 'Madhya Pradesh', lat: 22.6137, lng: 77.7623, platforms: 7 },
  { code: 'KOTA', name: 'Kota Jn', city: 'Kota', state: 'Rajasthan', lat: 25.2225, lng: 75.8813, platforms: 4 },
  { code: 'RTM', name: 'Ratlam Jn', city: 'Ratlam', state: 'Madhya Pradesh', lat: 23.3389, lng: 75.0504, platforms: 7 },
  { code: 'BRC', name: 'Vadodara Jn', city: 'Vadodara', state: 'Gujarat', lat: 22.3106, lng: 73.1812, platforms: 7 },
  { code: 'ST', name: 'Surat', city: 'Surat', state: 'Gujarat', lat: 21.2050, lng: 72.8407, platforms: 4 },
  { code: 'BVI', name: 'Borivali', city: 'Mumbai', state: 'Maharashtra', lat: 19.2290, lng: 72.8573, platforms: 8 },
  { code: 'BDTS', name: 'Bandra Terminus', city: 'Mumbai', state: 'Maharashtra', lat: 19.0623, lng: 72.8406, platforms: 7 },
  { code: 'MMCT', name: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra', lat: 18.9712, lng: 72.8195, platforms: 9 },
  { code: 'CSMT', name: 'Chhatrapati Shivaji Maharaj Terminus', city: 'Mumbai', state: 'Maharashtra', lat: 18.9401, lng: 72.8353, platforms: 18 },
  { code: 'KYN', name: 'Kalyan Jn', city: 'Kalyan', state: 'Maharashtra', lat: 19.2351, lng: 73.1306, platforms: 8 },
  { code: 'NK', name: 'Nashik Road', city: 'Nashik', state: 'Maharashtra', lat: 19.9482, lng: 73.8427, platforms: 4 },
  { code: 'BSL', name: 'Bhusaval Jn', city: 'Bhusaval', state: 'Maharashtra', lat: 21.0455, lng: 75.7867, platforms: 8 },
  { code: 'LNL', name: 'Lonavala', city: 'Lonavala', state: 'Maharashtra', lat: 18.7481, lng: 73.4094, platforms: 3 },
  { code: 'PUNE', name: 'Pune Jn', city: 'Pune', state: 'Maharashtra', lat: 18.5289, lng: 73.8744, platforms: 6 },
  { code: 'DD', name: 'Daund Jn', city: 'Daund', state: 'Maharashtra', lat: 18.4628, lng: 74.5797, platforms: 5 },
  { code: 'SUR', name: 'Solapur', city: 'Solapur', state: 'Maharashtra', lat: 17.6606, lng: 75.8931, platforms: 5 },
  { code: 'KLBG', name: 'Kalaburagi', city: 'Kalaburagi', state: 'Karnataka', lat: 17.3193, lng: 76.8344, platforms: 4 },
  { code: 'GTL', name: 'Guntakal Jn', city: 'Guntakal', state: 'Andhra Pradesh', lat: 15.1705, lng: 77.3679, platforms: 7 },
  { code: 'SBC', name: 'KSR Bengaluru', city: 'Bengaluru', state: 'Karnataka', lat: 12.9781, lng: 77.5697, platforms: 10 },
  { code: 'NGP', name: 'Nagpur Jn', city: 'Nagpur', state: 'Maharashtra', lat: 21.1524, lng: 79.0888, platforms: 8 },
  { code: 'BPQ', name: 'Balharshah', city: 'Ballarpur', state: 'Maharashtra', lat: 19.8529, lng: 79.3508, platforms: 5 },
  { code: 'WL', name: 'Warangal', city: 'Warangal', state: 'Telangana', lat: 17.9689, lng: 79.5992, platforms: 4 },
  { code: 'SC', name: 'Secunderabad Jn', city: 'Hyderabad', state: 'Telangana', lat: 17.4344, lng: 78.5013, platforms: 10 },
  { code: 'BZA', name: 'Vijayawada Jn', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5187, lng: 80.6198, platforms: 10 },
  { code: 'NLR', name: 'Nellore', city: 'Nellore', state: 'Andhra Pradesh', lat: 14.4535, lng: 79.9857, platforms: 4 },
  { code: 'MAS', name: 'MGR Chennai Central', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2750, platforms: 17 },
  { code: 'KPD', name: 'Katpadi Jn', city: 'Vellore', state: 'Tamil Nadu', lat: 12.9718, lng: 79.1381, platforms: 5 },
  { code: 'JTJ', name: 'Jolarpettai Jn', city: 'Jolarpettai', state: 'Tamil Nadu', lat: 12.5664, lng: 78.5736, platforms: 5 },
  { code: 'BWT', name: 'Bangarapet', city: 'Bangarapet', state: 'Karnataka', lat: 12.9897, lng: 78.1763, platforms: 4 },
  { code: 'CNB', name: 'Kanpur Central', city: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4538, lng: 80.3510, platforms: 10 },
  { code: 'PRYJ', name: 'Prayagraj Jn', city: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4461, lng: 81.8300, platforms: 10 },
  { code: 'DDU', name: 'Pt. DD Upadhyaya Jn', city: 'Mughalsarai', state: 'Uttar Pradesh', lat: 25.2804, lng: 83.1167, platforms: 8 },
  { code: 'GAYA', name: 'Gaya Jn', city: 'Gaya', state: 'Bihar', lat: 24.8035, lng: 85.0022, platforms: 9 },
  { code: 'DHN', name: 'Dhanbad Jn', city: 'Dhanbad', state: 'Jharkhand', lat: 23.7920, lng: 86.4287, platforms: 8 },
  { code: 'HWH', name: 'Howrah Jn', city: 'Kolkata', state: 'West Bengal', lat: 22.5839, lng: 88.3426, platforms: 23 },
  { code: 'KGP', name: 'Kharagpur Jn', city: 'Kharagpur', state: 'West Bengal', lat: 22.3396, lng: 87.3250, platforms: 12 },
  { code: 'BBS', name: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', lat: 20.2665, lng: 85.8436, platforms: 6 },
  { code: 'INDB', name: 'Indore Jn', city: 'Indore', state: 'Madhya Pradesh', lat: 22.7176, lng: 75.8682, platforms: 6 },
  { code: 'UJN', name: 'Ujjain Jn', city: 'Ujjain', state: 'Madhya Pradesh', lat: 23.1793, lng: 75.7849, platforms: 8 },
  { code: 'DWX', name: 'Dewas', city: 'Dewas', state: 'Madhya Pradesh', lat: 22.9659, lng: 76.0553, platforms: 3 },
  { code: 'MKC', name: 'Maksi Jn', city: 'Maksi', state: 'Madhya Pradesh', lat: 23.2626, lng: 76.1453, platforms: 3 },
  { code: 'SJP', name: 'Shujalpur', city: 'Shujalpur', state: 'Madhya Pradesh', lat: 23.4037, lng: 76.7095, platforms: 3 },
  { code: 'SEH', name: 'Sehore', city: 'Sehore', state: 'Madhya Pradesh', lat: 23.2003, lng: 77.0851, platforms: 3 },
  { code: 'BZU', name: 'Betul', city: 'Betul', state: 'Madhya Pradesh', lat: 21.9064, lng: 77.9010, platforms: 3 },
  { code: 'VSKP', name: 'Visakhapatnam', city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.7219, lng: 83.2896, platforms: 8 },
];

const TRAINS = [
  {
    train_number: '12951',
    name: 'Mumbai Central - New Delhi Tejas Rajdhani Express',
    type: 'Rajdhani',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'MMCT', arrival_time: '17:00', departure_time: '17:00', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'BVI', arrival_time: '17:22', departure_time: '17:24', day_offset: 1, distance_km: 30, halt_minutes: 2, platform: '6' },
      { station_code: 'ST', arrival_time: '19:43', departure_time: '19:48', day_offset: 1, distance_km: 263, halt_minutes: 5, platform: '1' },
      { station_code: 'BRC', arrival_time: '21:06', departure_time: '21:16', day_offset: 1, distance_km: 392, halt_minutes: 10, platform: '2' },
      { station_code: 'RTM', arrival_time: '00:25', departure_time: '00:28', day_offset: 2, distance_km: 653, halt_minutes: 3, platform: '4' },
      { station_code: 'KOTA', arrival_time: '03:15', departure_time: '03:25', day_offset: 2, distance_km: 920, halt_minutes: 10, platform: '1' },
      { station_code: 'NDLS', arrival_time: '08:32', departure_time: '08:32', day_offset: 2, distance_km: 1386, halt_minutes: 0, platform: '3' },
    ],
  },
  {
    train_number: '12925',
    name: 'Paschim Superfast Express (Mumbai - New Delhi Leg)',
    type: 'Superfast',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'MMCT', arrival_time: '11:25', departure_time: '11:25', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '4' },
      { station_code: 'BVI', arrival_time: '11:55', departure_time: '11:58', day_offset: 1, distance_km: 30, halt_minutes: 3, platform: '5' },
      { station_code: 'ST', arrival_time: '15:50', departure_time: '15:55', day_offset: 1, distance_km: 263, halt_minutes: 5, platform: '2' },
      { station_code: 'BRC', arrival_time: '17:50', departure_time: '18:00', day_offset: 1, distance_km: 392, halt_minutes: 10, platform: '3' },
      { station_code: 'RTM', arrival_time: '22:20', departure_time: '22:30', day_offset: 1, distance_km: 653, halt_minutes: 10, platform: '2' },
      { station_code: 'KOTA', arrival_time: '02:35', departure_time: '02:45', day_offset: 2, distance_km: 920, halt_minutes: 10, platform: '2' },
      { station_code: 'NDLS', arrival_time: '10:40', departure_time: '10:40', day_offset: 2, distance_km: 1386, halt_minutes: 0, platform: '6' },
    ],
  },
  {
    train_number: '12952',
    name: 'New Delhi - Mumbai Central Tejas Rajdhani Express',
    type: 'Rajdhani',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'NDLS', arrival_time: '16:55', departure_time: '16:55', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '3' },
      { station_code: 'KOTA', arrival_time: '21:30', departure_time: '21:40', day_offset: 1, distance_km: 466, halt_minutes: 10, platform: '2' },
      { station_code: 'RTM', arrival_time: '00:27', departure_time: '00:30', day_offset: 2, distance_km: 733, halt_minutes: 3, platform: '5' },
      { station_code: 'BRC', arrival_time: '03:40', departure_time: '03:50', day_offset: 2, distance_km: 994, halt_minutes: 10, platform: '1' },
      { station_code: 'ST', arrival_time: '05:13', departure_time: '05:18', day_offset: 2, distance_km: 1123, halt_minutes: 5, platform: '2' },
      { station_code: 'BVI', arrival_time: '07:51', departure_time: '07:53', day_offset: 2, distance_km: 1356, halt_minutes: 2, platform: '5' },
      { station_code: 'MMCT', arrival_time: '08:35', departure_time: '08:35', day_offset: 2, distance_km: 1386, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '19019',
    name: 'Bandra Terminus - Haridwar Express (Western Corridor)',
    type: 'Express',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'BDTS', arrival_time: '00:20', departure_time: '00:20', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '4' },
      { station_code: 'BVI', arrival_time: '00:46', departure_time: '00:49', day_offset: 1, distance_km: 19, halt_minutes: 3, platform: '7' },
      { station_code: 'ST', arrival_time: '04:20', departure_time: '04:25', day_offset: 1, distance_km: 252, halt_minutes: 5, platform: '3' },
      { station_code: 'BRC', arrival_time: '06:25', departure_time: '06:35', day_offset: 1, distance_km: 381, halt_minutes: 10, platform: '3' },
      { station_code: 'RTM', arrival_time: '11:30', departure_time: '11:45', day_offset: 1, distance_km: 642, halt_minutes: 15, platform: '2' },
      { station_code: 'KOTA', arrival_time: '17:15', departure_time: '17:25', day_offset: 1, distance_km: 909, halt_minutes: 10, platform: '3' },
      { station_code: 'MTJ', arrival_time: '23:10', departure_time: '23:15', day_offset: 1, distance_km: 1234, halt_minutes: 5, platform: '2' },
      { station_code: 'NZM', arrival_time: '02:30', departure_time: '02:45', day_offset: 2, distance_km: 1368, halt_minutes: 15, platform: '1' },
    ],
  },
  {
    train_number: '12002',
    name: 'New Delhi - Bhopal Shatabdi Express',
    type: 'Shatabdi',
    operator: 'Northern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'NDLS', arrival_time: '06:00', departure_time: '06:00', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'MTJ', arrival_time: '07:22', departure_time: '07:24', day_offset: 1, distance_km: 141, halt_minutes: 2, platform: '1' },
      { station_code: 'AGC', arrival_time: '07:50', departure_time: '07:55', day_offset: 1, distance_km: 195, halt_minutes: 5, platform: '1' },
      { station_code: 'GWL', arrival_time: '09:05', departure_time: '09:07', day_offset: 1, distance_km: 313, halt_minutes: 2, platform: '1' },
      { station_code: 'VGLJ', arrival_time: '10:25', departure_time: '10:33', day_offset: 1, distance_km: 410, halt_minutes: 8, platform: '2' },
      { station_code: 'BPL', arrival_time: '14:05', departure_time: '14:05', day_offset: 1, distance_km: 702, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '12001',
    name: 'Bhopal - New Delhi Shatabdi Express',
    type: 'Shatabdi',
    operator: 'Northern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'BPL', arrival_time: '15:15', departure_time: '15:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'VGLJ', arrival_time: '18:32', departure_time: '18:40', day_offset: 1, distance_km: 292, halt_minutes: 8, platform: '1' },
      { station_code: 'GWL', arrival_time: '19:45', departure_time: '19:47', day_offset: 1, distance_km: 389, halt_minutes: 2, platform: '2' },
      { station_code: 'AGC', arrival_time: '21:10', departure_time: '21:15', day_offset: 1, distance_km: 507, halt_minutes: 5, platform: '2' },
      { station_code: 'MTJ', arrival_time: '21:48', departure_time: '21:50', day_offset: 1, distance_km: 561, halt_minutes: 2, platform: '2' },
      { station_code: 'NDLS', arrival_time: '23:50', departure_time: '23:50', day_offset: 1, distance_km: 702, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '12627',
    name: 'Karnataka Express (Bengaluru - New Delhi)',
    type: 'Superfast',
    operator: 'South Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'SBC', arrival_time: '19:20', departure_time: '19:20', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '2' },
      { station_code: 'GTL', arrival_time: '01:55', departure_time: '02:00', day_offset: 2, distance_km: 356, halt_minutes: 5, platform: '3' },
      { station_code: 'KLBG', arrival_time: '06:35', departure_time: '06:40', day_offset: 2, distance_km: 632, halt_minutes: 5, platform: '2' },
      { station_code: 'SUR', arrival_time: '08:15', departure_time: '08:25', day_offset: 2, distance_km: 745, halt_minutes: 10, platform: '1' },
      { station_code: 'DD', arrival_time: '10:55', departure_time: '11:10', day_offset: 2, distance_km: 932, halt_minutes: 15, platform: '2' },
      { station_code: 'BSL', arrival_time: '18:55', departure_time: '19:00', day_offset: 2, distance_km: 1384, halt_minutes: 5, platform: '3' },
      { station_code: 'ET', arrival_time: '22:55', departure_time: '23:05', day_offset: 2, distance_km: 1691, halt_minutes: 10, platform: '4' },
      { station_code: 'BPL', arrival_time: '00:45', departure_time: '00:50', day_offset: 3, distance_km: 1783, halt_minutes: 5, platform: '2' },
      { station_code: 'VGLJ', arrival_time: '04:20', departure_time: '04:28', day_offset: 3, distance_km: 2075, halt_minutes: 8, platform: '4' },
      { station_code: 'GWL', arrival_time: '05:45', departure_time: '05:47', day_offset: 3, distance_km: 2172, halt_minutes: 2, platform: '1' },
      { station_code: 'AGC', arrival_time: '07:20', departure_time: '07:25', day_offset: 3, distance_km: 2290, halt_minutes: 5, platform: '3' },
      { station_code: 'MTJ', arrival_time: '08:05', departure_time: '08:07', day_offset: 3, distance_km: 2344, halt_minutes: 2, platform: '1' },
      { station_code: 'NDLS', arrival_time: '10:30', departure_time: '10:30', day_offset: 3, distance_km: 2485, halt_minutes: 0, platform: '6' },
    ],
  },
  {
    train_number: '12137',
    name: 'Punjab Mail (Mumbai CSMT - New Delhi Leg)',
    type: 'Superfast',
    operator: 'Central Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'CSMT', arrival_time: '19:35', departure_time: '19:35', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '12' },
      { station_code: 'KYN', arrival_time: '20:27', departure_time: '20:30', day_offset: 1, distance_km: 54, halt_minutes: 3, platform: '4' },
      { station_code: 'NK', arrival_time: '22:55', departure_time: '23:00', day_offset: 1, distance_km: 188, halt_minutes: 5, platform: '1' },
      { station_code: 'BSL', arrival_time: '02:05', departure_time: '02:10', day_offset: 2, distance_km: 444, halt_minutes: 5, platform: '2' },
      { station_code: 'ET', arrival_time: '06:20', departure_time: '06:30', day_offset: 2, distance_km: 751, halt_minutes: 10, platform: '1' },
      { station_code: 'BPL', arrival_time: '08:15', departure_time: '08:25', day_offset: 2, distance_km: 843, halt_minutes: 10, platform: '3' },
      { station_code: 'VGLJ', arrival_time: '12:15', departure_time: '12:23', day_offset: 2, distance_km: 1135, halt_minutes: 8, platform: '2' },
      { station_code: 'GWL', arrival_time: '13:48', departure_time: '13:50', day_offset: 2, distance_km: 1232, halt_minutes: 2, platform: '1' },
      { station_code: 'AGC', arrival_time: '15:25', departure_time: '15:30', day_offset: 2, distance_km: 1350, halt_minutes: 5, platform: '2' },
      { station_code: 'MTJ', arrival_time: '16:15', departure_time: '16:17', day_offset: 2, distance_km: 1404, halt_minutes: 2, platform: '2' },
      { station_code: 'NDLS', arrival_time: '19:15', departure_time: '19:15', day_offset: 2, distance_km: 1545, halt_minutes: 0, platform: '5' },
    ],
  },
  {
    train_number: '12622',
    name: 'Tamil Nadu Express (New Delhi - Chennai)',
    type: 'Superfast',
    operator: 'Southern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'NDLS', arrival_time: '21:05', departure_time: '21:05', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '2' },
      { station_code: 'AGC', arrival_time: '23:25', departure_time: '23:30', day_offset: 1, distance_km: 195, halt_minutes: 5, platform: '1' },
      { station_code: 'GWL', arrival_time: '01:02', departure_time: '01:04', day_offset: 2, distance_km: 313, halt_minutes: 2, platform: '2' },
      { station_code: 'VGLJ', arrival_time: '02:15', departure_time: '02:23', day_offset: 2, distance_km: 410, halt_minutes: 8, platform: '3' },
      { station_code: 'BPL', arrival_time: '06:00', departure_time: '06:05', day_offset: 2, distance_km: 702, halt_minutes: 5, platform: '4' },
      { station_code: 'ET', arrival_time: '07:45', departure_time: '07:55', day_offset: 2, distance_km: 794, halt_minutes: 10, platform: '3' },
      { station_code: 'NGP', arrival_time: '12:00', departure_time: '12:10', day_offset: 2, distance_km: 1091, halt_minutes: 10, platform: '1' },
      { station_code: 'BPQ', arrival_time: '15:10', departure_time: '15:15', day_offset: 2, distance_km: 1300, halt_minutes: 5, platform: '2' },
      { station_code: 'WL', arrival_time: '18:20', departure_time: '18:22', day_offset: 2, distance_km: 1545, halt_minutes: 2, platform: '1' },
      { station_code: 'BZA', arrival_time: '21:35', departure_time: '21:45', day_offset: 2, distance_km: 1753, halt_minutes: 10, platform: '6' },
      { station_code: 'NLR', arrival_time: '01:10', departure_time: '01:12', day_offset: 3, distance_km: 2008, halt_minutes: 2, platform: '1' },
      { station_code: 'MAS', arrival_time: '04:35', departure_time: '04:35', day_offset: 3, distance_km: 2183, halt_minutes: 0, platform: '3' },
    ],
  },
  {
    train_number: '12723',
    name: 'Telangana Express (Hyderabad - New Delhi)',
    type: 'Superfast',
    operator: 'South Central Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'SC', arrival_time: '06:25', departure_time: '06:25', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'BPQ', arrival_time: '11:45', departure_time: '11:50', day_offset: 1, distance_km: 363, halt_minutes: 5, platform: '1' },
      { station_code: 'NGP', arrival_time: '15:15', departure_time: '15:25', day_offset: 1, distance_km: 572, halt_minutes: 10, platform: '2' },
      { station_code: 'ET', arrival_time: '19:45', departure_time: '19:55', day_offset: 1, distance_km: 869, halt_minutes: 10, platform: '2' },
      { station_code: 'BPL', arrival_time: '21:30', departure_time: '21:40', day_offset: 1, distance_km: 961, halt_minutes: 10, platform: '1' },
      { station_code: 'VGLJ', arrival_time: '01:25', departure_time: '01:33', day_offset: 2, distance_km: 1253, halt_minutes: 8, platform: '1' },
      { station_code: 'GWL', arrival_time: '02:50', departure_time: '02:52', day_offset: 2, distance_km: 1350, halt_minutes: 2, platform: '1' },
      { station_code: 'AGC', arrival_time: '04:30', departure_time: '04:35', day_offset: 2, distance_km: 1468, halt_minutes: 5, platform: '1' },
      { station_code: 'MTJ', arrival_time: '05:18', departure_time: '05:20', day_offset: 2, distance_km: 1522, halt_minutes: 2, platform: '1' },
      { station_code: 'NDLS', arrival_time: '07:55', departure_time: '07:55', day_offset: 2, distance_km: 1663, halt_minutes: 0, platform: '4' },
    ],
  },
  {
    train_number: '12301',
    name: 'Howrah - New Delhi Rajdhani Express',
    type: 'Rajdhani',
    operator: 'Eastern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'HWH', arrival_time: '16:50', departure_time: '16:50', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '9' },
      { station_code: 'DHN', arrival_time: '19:55', departure_time: '20:00', day_offset: 1, distance_km: 259, halt_minutes: 5, platform: '2' },
      { station_code: 'GAYA', arrival_time: '22:30', departure_time: '22:35', day_offset: 1, distance_km: 458, halt_minutes: 5, platform: '1' },
      { station_code: 'DDU', arrival_time: '01:15', departure_time: '01:25', day_offset: 2, distance_km: 661, halt_minutes: 10, platform: '3' },
      { station_code: 'PRYJ', arrival_time: '03:15', departure_time: '03:18', day_offset: 2, distance_km: 814, halt_minutes: 3, platform: '1' },
      { station_code: 'CNB', arrival_time: '05:25', departure_time: '05:30', day_offset: 2, distance_km: 1009, halt_minutes: 5, platform: '4' },
      { station_code: 'NDLS', arrival_time: '10:05', departure_time: '10:05', day_offset: 2, distance_km: 1451, halt_minutes: 0, platform: '7' },
    ],
  },
  {
    train_number: '12302',
    name: 'New Delhi - Howrah Rajdhani Express',
    type: 'Rajdhani',
    operator: 'Eastern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'NDLS', arrival_time: '16:50', departure_time: '16:50', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '8' },
      { station_code: 'CNB', arrival_time: '21:35', departure_time: '21:40', day_offset: 1, distance_km: 442, halt_minutes: 5, platform: '2' },
      { station_code: 'PRYJ', arrival_time: '23:43', departure_time: '23:45', day_offset: 1, distance_km: 637, halt_minutes: 2, platform: '2' },
      { station_code: 'DDU', arrival_time: '01:55', departure_time: '02:05', day_offset: 2, distance_km: 790, halt_minutes: 10, platform: '2' },
      { station_code: 'GAYA', arrival_time: '04:08', departure_time: '04:13', day_offset: 2, distance_km: 993, halt_minutes: 5, platform: '2' },
      { station_code: 'DHN', arrival_time: '06:50', departure_time: '06:55', day_offset: 2, distance_km: 1192, halt_minutes: 5, platform: '3' },
      { station_code: 'HWH', arrival_time: '09:55', departure_time: '09:55', day_offset: 2, distance_km: 1451, halt_minutes: 0, platform: '9' },
    ],
  },
  {
    train_number: '12123',
    name: 'Deccan Queen (Mumbai CSMT - Pune)',
    type: 'Superfast',
    operator: 'Central Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'CSMT', arrival_time: '17:10', departure_time: '17:10', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '7' },
      { station_code: 'KYN', arrival_time: '17:58', departure_time: '18:00', day_offset: 1, distance_km: 54, halt_minutes: 2, platform: '6' },
      { station_code: 'LNL', arrival_time: '19:18', departure_time: '19:20', day_offset: 1, distance_km: 128, halt_minutes: 2, platform: '2' },
      { station_code: 'PUNE', arrival_time: '20:25', departure_time: '20:25', day_offset: 1, distance_km: 192, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '12124',
    name: 'Deccan Queen (Pune - Mumbai CSMT)',
    type: 'Superfast',
    operator: 'Central Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'PUNE', arrival_time: '07:15', departure_time: '07:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'LNL', arrival_time: '08:13', departure_time: '08:15', day_offset: 1, distance_km: 64, halt_minutes: 2, platform: '1' },
      { station_code: 'KYN', arrival_time: '09:38', departure_time: '09:40', day_offset: 1, distance_km: 138, halt_minutes: 2, platform: '5' },
      { station_code: 'CSMT', arrival_time: '10:25', departure_time: '10:25', day_offset: 1, distance_km: 192, halt_minutes: 0, platform: '7' },
    ],
  },
  {
    train_number: '12007',
    name: 'Chennai - Mysuru Shatabdi (Bengaluru Leg)',
    type: 'Shatabdi',
    operator: 'Southern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'MAS', arrival_time: '06:00', departure_time: '06:00', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '4' },
      { station_code: 'KPD', arrival_time: '07:38', departure_time: '07:40', day_offset: 1, distance_km: 130, halt_minutes: 2, platform: '2' },
      { station_code: 'JTJ', arrival_time: '08:38', departure_time: '08:40', day_offset: 1, distance_km: 214, halt_minutes: 2, platform: '1' },
      { station_code: 'BWT', arrival_time: '09:38', departure_time: '09:40', day_offset: 1, distance_km: 292, halt_minutes: 2, platform: '2' },
      { station_code: 'SBC', arrival_time: '10:50', departure_time: '10:50', day_offset: 1, distance_km: 362, halt_minutes: 0, platform: '5' },
    ],
  },
  {
    train_number: '12008',
    name: 'Mysuru - Chennai Shatabdi (Bengaluru Leg)',
    type: 'Shatabdi',
    operator: 'Southern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'SBC', arrival_time: '07:15', departure_time: '07:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '3' },
      { station_code: 'BWT', arrival_time: '08:13', departure_time: '08:15', day_offset: 1, distance_km: 70, halt_minutes: 2, platform: '1' },
      { station_code: 'JTJ', arrival_time: '09:13', departure_time: '09:15', day_offset: 1, distance_km: 148, halt_minutes: 2, platform: '3' },
      { station_code: 'KPD', arrival_time: '10:13', departure_time: '10:15', day_offset: 1, distance_km: 232, halt_minutes: 2, platform: '1' },
      { station_code: 'MAS', arrival_time: '12:00', departure_time: '12:00', day_offset: 1, distance_km: 362, halt_minutes: 0, platform: '4' },
    ],
  },
  {
    train_number: '12839',
    name: 'Howrah - Chennai Central Mail',
    type: 'Superfast',
    operator: 'South Eastern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'HWH', arrival_time: '23:55', departure_time: '23:55', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '19' },
      { station_code: 'KGP', arrival_time: '01:35', departure_time: '01:40', day_offset: 2, distance_km: 116, halt_minutes: 5, platform: '4' },
      { station_code: 'BBS', arrival_time: '06:20', departure_time: '06:25', day_offset: 2, distance_km: 437, halt_minutes: 5, platform: '1' },
      { station_code: 'VSKP', arrival_time: '13:15', departure_time: '13:35', day_offset: 2, distance_km: 880, halt_minutes: 20, platform: '2' },
      { station_code: 'BZA', arrival_time: '19:45', departure_time: '19:55', day_offset: 2, distance_km: 1230, halt_minutes: 10, platform: '5' },
      { station_code: 'NLR', arrival_time: '23:30', departure_time: '23:32', day_offset: 2, distance_km: 1485, halt_minutes: 2, platform: '2' },
      { station_code: 'MAS', arrival_time: '03:15', departure_time: '03:15', day_offset: 3, distance_km: 1660, halt_minutes: 0, platform: '6' },
    ],
  },
  {
    train_number: '12840',
    name: 'Chennai Central - Howrah Mail',
    type: 'Superfast',
    operator: 'South Eastern Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'MAS', arrival_time: '19:15', departure_time: '19:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '7' },
      { station_code: 'NLR', arrival_time: '21:55', departure_time: '21:57', day_offset: 1, distance_km: 175, halt_minutes: 2, platform: '1' },
      { station_code: 'BZA', arrival_time: '01:40', departure_time: '01:50', day_offset: 2, distance_km: 430, halt_minutes: 10, platform: '4' },
      { station_code: 'VSKP', arrival_time: '08:05', departure_time: '08:25', day_offset: 2, distance_km: 780, halt_minutes: 20, platform: '1' },
      { station_code: 'BBS', arrival_time: '14:40', departure_time: '14:45', day_offset: 2, distance_km: 1223, halt_minutes: 5, platform: '2' },
      { station_code: 'KGP', arrival_time: '19:35', departure_time: '19:40', day_offset: 2, distance_km: 1544, halt_minutes: 5, platform: '3' },
      { station_code: 'HWH', arrival_time: '21:50', departure_time: '21:50', day_offset: 2, distance_km: 1660, halt_minutes: 0, platform: '20' },
    ],
  },
  // Indore - Bhopal corridor. Timings follow public timetables (Nov 2026); some
  // intermediate times are estimated and should be checked with Indian Railways.
  {
    train_number: '20911',
    name: 'Indore - Nagpur Vande Bharat Express',
    type: 'Vande Bharat',
    operator: 'Western Railway',
    runs_on: 'Mon-Sat',
    stops: [
      { station_code: 'INDB', arrival_time: '06:10', departure_time: '06:10', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'UJN', arrival_time: '06:50', departure_time: '06:55', day_offset: 1, distance_km: 63, halt_minutes: 5, platform: '4' },
      { station_code: 'BPL', arrival_time: '09:10', departure_time: '09:15', day_offset: 1, distance_km: 246, halt_minutes: 5, platform: '1' },
      { station_code: 'ET', arrival_time: '10:45', departure_time: '10:47', day_offset: 1, distance_km: 338, halt_minutes: 2, platform: '2' },
      { station_code: 'BZU', arrival_time: '12:15', departure_time: '12:17', day_offset: 1, distance_km: 451, halt_minutes: 2, platform: '1' },
      { station_code: 'NGP', arrival_time: '14:35', departure_time: '14:35', day_offset: 1, distance_km: 642, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '20912',
    name: 'Nagpur - Indore Vande Bharat Express',
    type: 'Vande Bharat',
    operator: 'Western Railway',
    runs_on: 'Mon-Sat',
    stops: [
      { station_code: 'NGP', arrival_time: '15:20', departure_time: '15:20', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '1' },
      { station_code: 'BZU', arrival_time: '17:23', departure_time: '17:25', day_offset: 1, distance_km: 191, halt_minutes: 2, platform: '1' },
      { station_code: 'ET', arrival_time: '19:00', departure_time: '19:02', day_offset: 1, distance_km: 304, halt_minutes: 2, platform: '3' },
      { station_code: 'BPL', arrival_time: '20:30', departure_time: '20:35', day_offset: 1, distance_km: 396, halt_minutes: 5, platform: '1' },
      { station_code: 'UJN', arrival_time: '22:40', departure_time: '22:45', day_offset: 1, distance_km: 579, halt_minutes: 5, platform: '4' },
      { station_code: 'INDB', arrival_time: '23:45', departure_time: '23:45', day_offset: 1, distance_km: 642, halt_minutes: 0, platform: '1' },
    ],
  },
  {
    train_number: '19323',
    name: 'Indore - Bhopal Intercity Express',
    type: 'Intercity',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'INDB', arrival_time: '06:40', departure_time: '06:40', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '2' },
      { station_code: 'DWX', arrival_time: '07:21', departure_time: '07:23', day_offset: 1, distance_km: 38, halt_minutes: 2, platform: '1' },
      { station_code: 'MKC', arrival_time: '07:58', departure_time: '08:00', day_offset: 1, distance_km: 75, halt_minutes: 2, platform: '1' },
      { station_code: 'SJP', arrival_time: '08:40', departure_time: '08:42', day_offset: 1, distance_km: 124, halt_minutes: 2, platform: '1' },
      { station_code: 'SEH', arrival_time: '09:30', departure_time: '09:32', day_offset: 1, distance_km: 194, halt_minutes: 2, platform: '1' },
      { station_code: 'BPL', arrival_time: '10:55', departure_time: '10:55', day_offset: 1, distance_km: 233, halt_minutes: 0, platform: '4' },
    ],
  },
  {
    train_number: '19324',
    name: 'Bhopal - Indore Intercity Express',
    type: 'Intercity',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'BPL', arrival_time: '17:15', departure_time: '17:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '4' },
      { station_code: 'SEH', arrival_time: '17:45', departure_time: '17:47', day_offset: 1, distance_km: 39, halt_minutes: 2, platform: '1' },
      { station_code: 'SJP', arrival_time: '18:40', departure_time: '18:42', day_offset: 1, distance_km: 109, halt_minutes: 2, platform: '1' },
      { station_code: 'MKC', arrival_time: '19:38', departure_time: '19:40', day_offset: 1, distance_km: 158, halt_minutes: 2, platform: '1' },
      { station_code: 'DWX', arrival_time: '20:10', departure_time: '20:12', day_offset: 1, distance_km: 195, halt_minutes: 2, platform: '1' },
      { station_code: 'INDB', arrival_time: '21:30', departure_time: '21:30', day_offset: 1, distance_km: 233, halt_minutes: 0, platform: '2' },
    ],
  },
  {
    train_number: '19303',
    name: 'Indore - Bhopal Express',
    type: 'Express',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'INDB', arrival_time: '23:15', departure_time: '23:15', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '3' },
      { station_code: 'UJN', arrival_time: '00:35', departure_time: '00:45', day_offset: 2, distance_km: 79, halt_minutes: 10, platform: '5' },
      { station_code: 'BPL', arrival_time: '05:10', departure_time: '05:10', day_offset: 2, distance_km: 263, halt_minutes: 0, platform: '5' },
    ],
  },
  {
    train_number: '19304',
    name: 'Bhopal - Indore Express',
    type: 'Express',
    operator: 'Western Railway',
    runs_on: 'Daily',
    stops: [
      { station_code: 'BPL', arrival_time: '23:10', departure_time: '23:10', day_offset: 1, distance_km: 0, halt_minutes: 0, platform: '5' },
      { station_code: 'UJN', arrival_time: '02:55', departure_time: '03:05', day_offset: 2, distance_km: 184, halt_minutes: 10, platform: '5' },
      { station_code: 'INDB', arrival_time: '04:45', departure_time: '04:45', day_offset: 2, distance_km: 263, halt_minutes: 0, platform: '3' },
    ],
  },
];

function seedDatabase(db) {
  const stationCount = db.prepare('SELECT COUNT(*) AS count FROM stations').get().count;
  const trainCount = db.prepare('SELECT COUNT(*) AS count FROM trains').get().count;

  // Runs every start: adds any stations/trains that are missing, never changes existing ones.

  const insertStation = db.prepare(`
    INSERT OR IGNORE INTO stations (code, name, city, state, lat, lng, platforms)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertTrain = db.prepare(`
    INSERT OR IGNORE INTO trains (train_number, name, type, operator, runs_on, delay_minutes, is_custom)
    VALUES (?, ?, ?, ?, ?, 0, 0)
  `);

  const getTrainId = db.prepare('SELECT id FROM trains WHERE train_number = ?');

  const insertStop = db.prepare(`
    INSERT OR IGNORE INTO train_stops (
      train_id, stop_order, station_code, arrival_time, departure_time,
      day_offset, distance_km, halt_minutes, platform
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN;');
  try {
    for (const s of STATIONS) {
      insertStation.run(s.code, s.name, s.city, s.state, s.lat, s.lng, s.platforms);
    }

    for (const t of TRAINS) {
      const added = insertTrain.run(t.train_number, t.name, t.type, t.operator, t.runs_on);
      if (Number(added.changes) === 0) continue;
      const row = getTrainId.get(t.train_number);
      t.stops.forEach((stop, index) => {
        insertStop.run(
          row.id,
          index + 1,
          stop.station_code,
          stop.arrival_time,
          stop.departure_time,
          stop.day_offset,
          stop.distance_km,
          stop.halt_minutes,
          stop.platform
        );
      });
    }
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  const after = db.prepare('SELECT COUNT(*) AS count FROM trains').get().count;
  return { seeded: after > trainCount || stationCount === 0, stations: STATIONS.length, trains: after };
}

module.exports = {
  STATIONS,
  TRAINS,
  seedDatabase,
};
