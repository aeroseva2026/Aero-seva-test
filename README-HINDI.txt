AERO SEVA INTERNATIONAL COURIER & CARGO
Website + Admin Shipment Mapping
=================================

इस ZIP में क्या है
- Responsive Aero Seva home page
- Original logo file: assets/images/aero-seva-original-logo.png (जैसा मिला वैसा ही कॉपी)
- पुराने ZIP के उपलब्ध image assets: assets/images/
- Customer tracking: Aero Seva Bill Number से lookup
- Admin login (Supabase Auth), forgot-password link
- Admin shipment add/update/delete
- UPS, FedEx, DHL, Maahi, Other और India Post / Speed Post mapping
- Netlify Functions + Supabase SQL schema

महत्वपूर्ण: पुराने Global Express ZIP में admin123/password जैसा hard-coded admin password,
duplicate adminContent IDs, Firebase initialization की duplicate entries, और tracking script में
अस्तित्वहीन variables/गलत database calls थीं। इसलिए पुरानी Firebase login/database logic को
ज्यों का त्यों कॉपी नहीं किया गया। इसे सुरक्षित Supabase + Netlify Functions architecture में
साफ करके बनाया गया है।

SETUP (एक बार करना होगा)
1. Supabase Dashboard > SQL Editor खोलें और supabase/schema.sql पूरा Run करें।
2. Supabase > Authentication > Users में Aero Seva का admin email/password वाला user बनाएं।
3. SQL Editor में README के schema.sql में दिया हुआ UPDATE चलाएं; email को अपने admin email से बदलें।
   इससे उस user के app_metadata में role=admin लगेगा। Admin panel में वही account sign in कर पाएगा।
4. Supabase Project Settings > API से Project URL और anon/publishable key लें।
   assets/config.js में SUPABASE_URL और SUPABASE_ANON_KEY के placeholder बदलें।
5. Netlify Site configuration > Environment variables में ये तीन variables सेट करें:
   SUPABASE_URL = वही Project URL
   SUPABASE_ANON_KEY = वही anon/publishable key
   SUPABASE_SERVICE_ROLE_KEY = Supabase service_role/secret key
   SERVICE ROLE KEY केवल Netlify environment variables में रखें। इसे config.js या GitHub code में कभी न डालें।
6. पूरी ZIP extract करके उसके अंदर के files/folders GitHub repository के root में upload करें।
   Netlify publish directory "." और functions directory "netlify/functions" रखें।
7. Netlify पर नया deploy करें। फिर /admin/ खोलकर admin login करें।

TRACKING का इस्तेमाल
- Admin panel में Aero Seva Bill Number डालें (जैसे ASI-2026-00125)।
- Courier Partner में India Post / Speed Post चुनें।
- पोस्ट ऑफिस की receipt पर मिला consignment/tracking number AWB field में डालें।
- Save Shipment करें। ग्राहक मुख्य वेबसाइट पर Aero Seva bill number डालकर विवरण देखेगा।
- Speed Post के लिए partner tracking link India Post के official tracking portal पर खुलेगा।
  सरकारी पोर्टल पर tracking status उपलब्ध होने/अपडेट होने का समय India Post के नियंत्रण में है।
- यह वेबसाइट Aero Seva के database में आपके द्वारा डाले गए status/location/message को दिखाती है;
  यह अपने आप courier/post office का live status API से import नहीं करती।

सुरक्षा
- Service role key browser में नहीं जाती; यह केवल Netlify Functions में रहती है।
- Public tracking response में customer name नहीं दिखाया जाता।
- Admin API signed-in Supabase user को verify करती है और app_metadata.role=admin मांगती है।
- Supabase Auth में मजबूत password रखें और केवल भरोसेमंद admin user को role=admin दें।

नोट
इस build को browser से बाहरी Supabase credentials के बिना live backend पर end-to-end test नहीं किया जा सकता।
पहले ऊपर दिए गए Supabase और Netlify setup पूरे करें। इस ZIP में कोई Global Express Firebase
project key या default admin password इस्तेमाल नहीं किया गया है।
