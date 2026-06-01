import React from 'react';
import { Users, Target, Clock, Award, Shield, Globe } from 'lucide-react';
import mission from '../assets/mission.png';
import twentyFourSeven from '../assets/24sevenn.jpg';
import award from '../assets/award.jpg';


const AboutUs = ({ isDarkMode = false, language = 'en' }) => {
    const translations = {
        en: {
            title: 'About PowerLink Ethiopia',
            subtitle: 'Transforming electricity service delivery through digital innovation',
            users: 'Users',
            service: 'Service',
            response: 'Response',
            description: 'PowerLink is Ethiopia\'s premier digital platform for electricity service management, combining cutting-edge technology with customer-centric solutions.',
            ourMission: 'Our Mission',
            missionDesc: 'Reliable power service for all Ethiopians',
            service24: '24/7 Service',
            serviceDesc: 'Round-the-clock outage response',
            excellence: 'Excellence',
            excellenceDesc: 'Award-winning service quality',
            security: 'Security',
            securityDesc: 'Protected customer data',
            ourTeam: 'Our Team',
            teamDesc: '200+ dedicated professionals including engineers, technicians, and customer support specialists working together to keep Ethiopia powered.'
        },
        am: {
            title: 'ስለ PowerLink ኢትዮጵያ',
            subtitle: 'የኤሌክትሪክ አገልግሎት ስርጭትን በዲጂታል ፈጠራ ለውጥ ማድረግ',
            users: 'ተጠቃሚዎች',
            service: 'አገልግሎት',
            response: 'ምላሽ',
            description: 'PowerLink የኢትዮጵያ ዋነኛ ዲጂታል ፕላትፎርም ለኤሌክትሪክ አገልግሎት ማስተዳደር ሲሆን ዘመናዊ ቴክኖሎጂ ከደንበኛ-ማዕከላዊ መፍትሄዎች ጋር ያጣምራል።',
            ourMission: 'ሚሳዮናችን',
            missionDesc: 'ለሁሉም ኢትዮጵያውያን አስተማማኝ የኤሌክትሪክ አገልግሎት',
            service24: '24/7 አገልግሎት',
            serviceDesc: 'ሙሉ ጊዜ መቆራረጥ ምላሽ',
            excellence: 'ምርጥነት',
            excellenceDesc: 'ሙያዊ አገልግሎት ጥራት',
            security: 'ደህንነት',
            securityDesc: 'የደንበኛ ውሂብ ጥበቃ',
            ourTeam: 'ቡድናችን',
            teamDesc: '200+ ተወዳዳሪ ሙያተኞች ምህندሶች፣ ቴክኒሻኖች እና የደንበኛ ድጋፍ ስፔሻሊስቶች ኢትዮጵያን ብርሃን ለማቆየት አንድ ላይ ይሰራሉ።'
        }
    };

    const t = translations[language] || translations.en;

    const features = [
        {
            icon: <Target />,
            title: t.ourMission,
            desc: t.missionDesc,
            image: mission
        },
        {
            icon: <Clock />,
            title: t.service24,
            desc: t.serviceDesc,
            image: twentyFourSeven
        },
        {
            icon: <Award />,
            title: t.excellence,
            desc: t.excellenceDesc,
            image: award
        },
        {
            icon: <Shield />,
            title: t.security,
            desc: t.securityDesc,
            image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop'
        },
    ];

    return (
        <div id="about" className={`py-20 px-6 ${isDarkMode ? 'bg-black text-white' : 'bg-white'}`}>
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-16">
                    <h2 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.title}</h2>
                    <p className={`text-xl max-w-3xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {t.subtitle}
                    </p>
                </div>

                {/* Content Grid */}
                <div className="grid md:grid-cols-2 gap-12 items-center">
                    {/* Left - Image/Stats */}
                    <div className="space-y-8">
                        <div className="bg-blue-50 p-8 rounded-2xl">
                            <div className="flex justify-around text-center">
                                {['50K+', '24/7', '<2hr'].map((stat, idx) => (
                                    <div key={idx}>
                                        <div className="text-3xl font-bold text-blue-700">{stat}</div>
                                        <div className="text-gray-600 text-sm mt-2">
                                            {[t.users, t.service, t.response][idx]}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <p className={`leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            {t.description}
                        </p>
                    </div>

                    {/* Right - Features */}
                    <div className="grid grid-cols-2 gap-6">
                        {features.map((item, idx) => (
                            <div key={idx} className={`rounded-xl hover:shadow-lg transition-all duration-300 overflow-hidden border ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'}`}>
                                {/* Feature Image */}
                                <div className="relative w-full overflow-hidden bg-gray-50" style={{ minHeight: '200px', height: '200px' }}>
                                    <img
                                        src={item.image}
                                        alt={item.title}
                                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                                        style={{ objectPosition: 'center 50%' }}
                                        onError={(e) => {
                                            e.target.style.display = 'none';
                                        }}
                                    />
                                    {/* Remove overlay for mission card to make text visible, minimal overlay for others */}
                                    {idx !== 0 && (
                                        <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-transparent pointer-events-none"></div>
                                    )}
                                </div>
                                <div className="p-4">
                                    <h3 className={`font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{item.title}</h3>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Team Section */}
                <div className="mt-16 text-center">
                    <Users className="mx-auto text-blue-600 mb-4" size={40} />
                    <h3 className={`text-2xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.ourTeam}</h3>
                    <p className={`max-w-2xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        {t.teamDesc}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AboutUs;