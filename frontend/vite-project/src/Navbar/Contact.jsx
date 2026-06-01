import React, { useState } from 'react';
import { Mail, MapPin, MessageSquare, Send, CheckCircle } from 'lucide-react';

const Contact = ({ isDarkMode = false, language = 'en' }) => {
    const [formData, setFormData] = useState({ name: '', email: '', message: '' });
    const [submitted, setSubmitted] = useState(false);

    const translations = {
        en: {
            title: 'Contact Us',
            subtitle: 'Get in touch with our support team',
            contactInfo: 'Contact Information',
            customerSupport: 'Customer Support',
            supportEmail: 'support@powerlink.et',
            emailResponse: 'Email Response: < 2 hours',
            whatsapp: 'WhatsApp',
            whatsappNum: '+251 91 234 5678',
            businessHours: 'Business Hours: 8AM-8PM',
            headOffice: 'Head Office',
            officeLocation: 'Addis Ababa, Ethiopia',
            officeAddress: 'Kirkos Subcity, Street 123',
            sendMessage: 'Send Message',
            fullName: 'Full Name',
            yourName: 'Your Name',
            emailAddress: 'Email Address',
            yourEmail: 'you@example.com',
            message: 'Message',
            describeIssue: 'Describe your issue or question...',
            messageSent: 'Message Sent!',
            responseTime: 'We\'ll respond within 2 business hours.',
            serviceAreaMap: 'Service Area Map',
            mapComingSoon: 'Coming soon: Interactive map showing our service coverage across Ethiopia'
        },
        am: {
            title: 'ያግኙን',
            subtitle: 'ከድጋፍ ቡድናችን ጋር ግንኙነት ይፍጠሩ',
            contactInfo: 'የግንኙነት መረጃ',
            customerSupport: 'የደንበኛ ድጋፍ',
            supportEmail: 'support@powerlink.et',
            emailResponse: 'ኢሜይል ምላሽ: < 2 ሰዓታት',
            whatsapp: 'ዋትስአፕ',
            whatsappNum: '+251 91 234 5678',
            businessHours: 'የስራ ሰዓታት: 8AM-8PM',
            headOffice: 'ዋና ቢሮ',
            officeLocation: 'አዲስ አበባ፣ ኢትዮጵያ',
            officeAddress: 'ኪርኮስ ንዑስ ከተማ፣ ጎዳና 123',
            sendMessage: 'መልእክት ይላኩ',
            fullName: 'ሙሉ ስም',
            yourName: 'ስምዎ',
            emailAddress: 'ኢሜይል አድራሻ',
            yourEmail: 'you@example.com',
            message: 'መልእክት',
            describeIssue: 'ችግርዎን ወይም ጥያቄዎን ይግለጹ...',
            messageSent: 'መልእክት ተላከ!',
            responseTime: 'በ2 የስራ ቀናት ውስጥ ምላሽ እንሰጣለን።',
            serviceAreaMap: 'የአገልግሎት ሥፍራ ካርታ',
            mapComingSoon: 'በቅርቡ: በኢትዮጵያ ውስጥ የአገልግሎት ሽፋናችንን የሚያሳይ ተስተካካይ ካርታ'
        }
    };

    const t = translations[language] || translations.en;

    const handleSubmit = (e) => {
        e.preventDefault();
        console.log('Contact submitted:', formData);
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3000);
        setFormData({ name: '', email: '', message: '' });
    };

    const contactInfo = [
        { icon: <Mail />, title: t.customerSupport, detail: t.supportEmail, desc: t.emailResponse },
        { icon: <MessageSquare />, title: t.whatsapp, detail: t.whatsappNum, desc: t.businessHours },
        { icon: <MapPin />, title: t.headOffice, detail: t.officeLocation, desc: t.officeAddress }
    ];

    return (
        <div id="contact" className={`min-h-screen py-20 px-6 ${isDarkMode ? 'bg-black text-white' : 'bg-gradient-to-b from-gray-50 to-white'}`}>
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="text-center mb-16">
                    <h1 className={`text-5xl font-bold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.title}</h1>
                    <p className={`text-xl ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{t.subtitle}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-12">
                    {/* Left: Contact Info */}
                    <div className="space-y-8">
                        <h2 className={`text-3xl font-bold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.contactInfo}</h2>
                        {contactInfo.map((info, idx) => (
                            <div key={idx} className={`flex items-start p-6 rounded-xl shadow-md hover:shadow-lg transition ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}>
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-sm mr-4">{info.icon}</div>
                                <div>
                                    <h3 className={`font-bold text-lg ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{info.title}</h3>
                                    <p className={`font-semibold text-base my-1 ${isDarkMode ? 'text-blue-400' : 'text-blue-700'}`}>{info.detail}</p>
                                    <p className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{info.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Right: Contact Form */}
                    <div className={`p-8 rounded-2xl shadow-xl ${isDarkMode ? 'bg-gray-900' : 'bg-white'}`}>
                        <h2 className={`text-3xl font-bold mb-6 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.sendMessage}</h2>

                        {submitted ? (
                            <div className="text-center py-8 bg-green-50 rounded-xl">
                                <CheckCircle className="text-green-500 mx-auto mb-4" size={48} />
                                <h3 className={`text-xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{t.messageSent}</h3>
                                <p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>{t.responseTime}</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div>
                                    <label className={`block mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{t.fullName}</label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'border-gray-300'}`}
                                        placeholder={t.yourName}
                                    />
                                </div>

                                <div>
                                    <label className={`block mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{t.emailAddress}</label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'border-gray-300'}`}
                                        placeholder={t.yourEmail}
                                    />
                                </div>

                                <div>
                                    <label className={`block mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{t.message}</label>
                                    <textarea
                                        required
                                        rows="4"
                                        value={formData.message}
                                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                                        className={`w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white' : 'border-gray-300'}`}
                                        placeholder={t.describeIssue}
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center justify-center"
                                >
                                    <Send className="mr-2" /> {t.sendMessage}
                                </button>
                            </form>
                        )}
                    </div>
                </div>

                {/* Map Placeholder */}
                <div className={`mt-16 rounded-2xl p-8 text-center ${isDarkMode ? 'bg-gray-900' : 'bg-gray-200'}`}>
                    <MapPin className={`mx-auto mb-4 ${isDarkMode ? 'text-gray-500' : 'text-gray-400'}`} size={48} />
                    <h3 className={`text-2xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-700'}`}>{t.serviceAreaMap}</h3>
                    <p className={isDarkMode ? 'text-gray-300' : 'text-gray-600'}>{t.mapComingSoon}</p>
                </div>
            </div>
        </div>
    );
};

export default Contact;
