export const COUNTRY_CODES = [
    { code: 'IN', dialCode: '+91', name: 'India', minLength: 10, maxLength: 10 },
    { code: 'US', dialCode: '+1', name: 'United States', minLength: 10, maxLength: 10 },
    { code: 'GB', dialCode: '+44', name: 'United Kingdom', minLength: 10, maxLength: 11 },
    { code: 'AE', dialCode: '+971', name: 'UAE', minLength: 9, maxLength: 9 },
    { code: 'CA', dialCode: '+1', name: 'Canada', minLength: 10, maxLength: 10 },
    { code: 'AU', dialCode: '+61', name: 'Australia', minLength: 9, maxLength: 9 },
    { code: 'SG', dialCode: '+65', name: 'Singapore', minLength: 8, maxLength: 8 },
];
export const PROFILE_FOR_OPTIONS = [
    'Self',
    'Son',
    'Daughter',
    'Brother',
    'Sister',
];
export const GENDER_OPTIONS = ['Female', 'Male'];
export const MARITAL_STATUS_OPTIONS = [
    'Never married',
    'Divorced',
    'Widowed',
];
export const RELIGION_OPTIONS = [
    'Hindu',
    'Muslim',
    'Sikh',
    'Christian',
    'Jain',
    'Buddhist',
    'Other',
    'Prefer not to say',
];
export const MOTHER_TONGUE_OPTIONS = [
    'Hindi',
    'Punjabi',
    'Urdu',
    'Gujarati',
    'Marathi',
    'Bengali',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Odia',
    'English',
    'Other',
];
export const MANGLIK_OPTIONS = ['No', 'Yes', "Don't know"];
export const EDUCATION_OPTIONS = [
    'High School / 12th',
    'Diploma',
    'Graduate (B.Tech / B.Com / B.A. / B.Sc)',
    'Post Graduate (MBA / M.Tech / M.A.)',
    'Professional (CA / MBBS / MD / LLB)',
    'Doctorate (Ph.D)',
    'Other',
];
export const INCOME_OPTIONS = [
    'Below ₹3 LPA',
    '₹3–6 LPA',
    '₹6–10 LPA',
    '₹10–20 LPA',
    '₹20–35 LPA',
    '₹35+ LPA',
];
export const FAMILY_TYPE_OPTIONS = ['Nuclear', 'Joint'];
export const FAMILY_STATUS_OPTIONS = [
    'Middle Class',
    'Upper Middle',
    'Affluent',
];
export const SIBLING_OPTIONS = ['None', '1 Sibling', '2 Siblings', '3+ Siblings'];
export const DIET_OPTIONS = [
    'Vegetarian',
    'Eggetarian',
    'Non-Vegetarian',
    'Jain',
];
export const HABIT_OPTIONS = ['No', 'Occasionally', 'Yes'];
export const RELATIONSHIP_GOAL_OPTIONS = [
    {
        value: 'A long-term relationship',
        label: 'A long-term relationship',
        subtitle: 'Ready for something serious',
    },
    {
        value: 'Long-term, open to short',
        label: 'Long-term, open to short',
        subtitle: 'Serious, but not rushing',
    },
    {
        value: 'Short-term, open to long',
        label: 'Short-term, open to long',
        subtitle: 'Let us see where it goes',
    },
    {
        value: 'Something casual',
        label: 'Something casual',
        subtitle: 'Fun, with no big promises',
    },
    {
        value: 'New friends',
        label: 'New friends',
        subtitle: 'Good company first',
    },
    {
        value: 'Still figuring it out',
        label: 'Still figuring it out',
        subtitle: 'And that is okay',
    },
];
export const HOBBY_OPTIONS = [
    'Travel',
    'Music',
    'Cooking',
    'Fitness',
    'Reading',
    'Classical Dance',
    'Photography',
    'Trekking',
    'Yoga',
    'Cricket',
    'Art & Design',
    'Cinema',
];
export const POPULAR_CITIES = [
    'Delhi NCR',
    'Mumbai',
    'Bengaluru',
    'Hyderabad',
    'Pune',
    'Chandigarh',
    'Patiala',
    'Jaipur',
    'Lucknow',
    'Ahmedabad',
    'Chennai',
    'Kolkata',
];
export const INDIA_CITIES_BY_STATE = {
    'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Rajahmundry', 'Tirupati', 'Kakinada', 'Kadapa', 'Anantapur'],
    'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang', 'Ziro', 'Bomdila'],
    'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Nagaon', 'Tinsukia', 'Tezpur', 'Bongaigaon'],
    'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 'Arrah', 'Begusarai', 'Katihar', 'Munger'],
    'Chandigarh': ['Chandigarh'],
    'Chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon', 'Raigarh', 'Jagdalpur'],
    'Delhi': ['New Delhi', 'Delhi NCR', 'South Delhi', 'North Delhi', 'East Delhi', 'West Delhi', 'Dwarka', 'Rohini'],
    'Goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda'],
    'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Gandhinagar', 'Anand', 'Navsari', 'Morbi', 'Vapi'],
    'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak', 'Sonipat', 'Panchkula', 'Yamunanagar', 'Kurukshetra'],
    'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu', 'Manali', 'Hamirpur', 'Una', 'Bilaspur'],
    'Jammu & Kashmir': ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Kathua'],
    'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Hazaribagh', 'Giridih'],
    'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi', 'Kalaburagi', 'Davanagere', 'Ballari', 'Shivamogga', 'Udupi', 'Tumakuru'],
    'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur', 'Alappuzha', 'Palakkad', 'Kottayam'],
    'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Dewas', 'Satna', 'Ratlam', 'Rewa'],
    'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Navi Mumbai', 'Sangli', 'Jalgaon'],
    'Manipur': ['Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur'],
    'Meghalaya': ['Shillong', 'Tura', 'Jowai', 'Nongpoh'],
    'Mizoram': ['Aizawl', 'Lunglei', 'Champhai', 'Serchhip'],
    'Nagaland': ['Kohima', 'Dimapur', 'Mokokchung', 'Tuensang'],
    'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur', 'Sambalpur', 'Puri', 'Balasore'],
    'Puducherry': ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
    'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Pathankot', 'Hoshiarpur', 'Moga', 'Ferozepur'],
    'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner', 'Ajmer', 'Bhilwara', 'Alwar', 'Sikar', 'Bharatpur'],
    'Sikkim': ['Gangtok', 'Namchi', 'Gyalshing', 'Mangan'],
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Erode', 'Vellore', 'Thoothukudi', 'Thanjavur'],
    'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Ramagundam', 'Secunderabad'],
    'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar', 'Kailashahar'],
    'Uttar Pradesh': ['Lucknow', 'Noida', 'Greater Noida', 'Ghaziabad', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj', 'Meerut', 'Bareilly', 'Aligarh', 'Moradabad', 'Gorakhpur', 'Jhansi', 'Mathura'],
    'Uttarakhand': ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Nainital', 'Rishikesh', 'Rudrapur', 'Kashipur'],
    'West Bengal': ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol', 'Bardhaman', 'Malda', 'Kharagpur', 'Darjeeling'],
};
export const INDIA_STATES = Object.keys(INDIA_CITIES_BY_STATE);
export const HEIGHT_OPTIONS = (() => {
    const list = [];
    for (let feet = 4; feet <= 6; feet++) {
        for (let inch = 0; inch < 12; inch++) {
            if (feet === 4 && inch < 8)
                continue;
            if (feet === 6 && inch > 4)
                continue;
            list.push({
                label: `${feet}'${inch}"`,
                inches: feet * 12 + inch,
            });
        }
    }
    return list;
})();
export const STEP_TITLES = [
    'Basic Information',
    'What are you looking for?',
    'Religion & Community',
    'Education & Career',
    'Family Information',
    'Lifestyle & Bio',
    'Partner Preferences',
    'Photo & Verification',
];
