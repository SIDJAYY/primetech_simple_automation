import React, { useState, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, Send, ArrowLeft, CheckCircle2, User, Phone, Mail, Globe, MapPin, Briefcase, Building2, Apple as FilePdf, Shield, Check, PhoneIncoming, Facebook, Instagram, Youtube, Video, ShieldOff } from 'lucide-react';
import { jsPDF } from 'jspdf';

// Project Components
import Sidebar from './components/Sidebar';
import Overview from './views/Overview';
import UserManagement from './views/UserManagement';
import QRGenerator from './views/QRGenerator';
import IDCreator from './views/IDCreator';

// Supabase
import { supabase, uploadImage } from './supabase';

// UI Helpers
const getMapLink = (address) => {
    if (!address) return null;
    const lowerAddress = address.toLowerCase();
    if (lowerAddress.includes('sto. nino') || lowerAddress.includes('sto niño') || lowerAddress.includes('quezon city')) {
        return "https://www.google.com/maps/place/Primetech+Oil+Inc./@14.6506614,121.0150421,17z/data=!3m1!4b1!4m6!3m5!1s0x3397b75afc45cf79:0x152e2b16382c70ba!8m2!3d14.6506614!4d121.0176224!16s%2Fg%2F11h3c8hgxc";
    }
    if (lowerAddress.includes('baliwag')) {
        return "https://www.google.com/maps/place/Primetech+Oil,+Inc.+Baliwag+Plant/@14.9377499,120.8909051,18.02z/data=!4m6!3m5!1s0x33965563434b5895:0x136b23e6fdfedf6a!8m2!3d14.9384743!4d120.8898686!16s%2Fg%2F11fpqq4sgc";
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
};

const formatPhoneNumber = (num) => {
    if (!num) return '';
    if (num.includes(' | ')) {
        return num.split(' | ').map(formatPhoneNumber).join(' | ');
    }
    const digits = num.replace(/\D/g, '');
    let clean = digits;
    if (digits.length === 11 && digits.startsWith('0')) {
        clean = '63' + digits.substring(1);
    } else if (digits.length === 10 && digits.startsWith('9')) {
        clean = '63' + digits;
    }
    if (clean.length === 12 && clean.startsWith('63')) {
        return `+63 ${clean.substring(2, 5)} ${clean.substring(5, 8)} ${clean.substring(8)}`;
    }
    return num;
};

const InfoChip = ({ icon, label, value, action, onMultiClick }) => {
    // Handle multiple numbers
    const isMulti = value && value.includes(' | ');
    const parts = isMulti ? value.split(' | ') : [value];

    const handleMultiAction = (e) => {
        if (!isMulti) return;
        e.preventDefault();
        e.stopPropagation();
        onMultiClick(parts, label);
    };

    const Wrapper = (action && !isMulti) ? 'a' : 'div';

    return (
        <Wrapper
            href={isMulti ? undefined : action}
            target={(!isMulti && action?.startsWith('http')) ? '_blank' : undefined}
            onClick={isMulti ? handleMultiAction : undefined}
            className="info-chip-wrapper"
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                padding: '1rem',
                background: 'white',
                borderRadius: '1rem',
                border: '1px solid #e2e8f0',
                textDecoration: 'none',
                color: 'inherit',
                transition: 'all 0.2s',
                cursor: (action || isMulti) ? 'pointer' : 'default'
            }}
            onMouseOver={(e) => {
                if (action || isMulti) {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)';
                }
            }}
            onMouseOut={(e) => {
                if (action || isMulti) {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'none';
                }
            }}
        >
            <div className="info-chip-inner" style={{ display: 'flex', alignItems: 'center', gap: '1rem', width: '100%' }}>
                <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--primary)',
                    minWidth: '44px'
                }}>
                    {React.cloneElement(icon, { size: 20 })}
                </div>
                <div style={{ flex: 1 }}>
                    <div style={{
                        fontSize: '0.75rem',
                        fontWeight: '600',
                        color: '#94a3b8',
                        marginBottom: '0.1rem',
                        fontFamily: 'var(--font-main)'
                    }}>{label}</div>
                    <div style={{
                        fontSize: '1rem',
                        fontWeight: '600',
                        color: 'var(--text-main)',
                        wordBreak: 'break-word',
                        fontFamily: 'var(--font-main)',
                        letterSpacing: '-0.01em'
                    }}>{value || 'N/A'}</div>
                </div>
            </div>
        </Wrapper>
    );
};

function App() {
    const [step, setStep] = useState('loading'); // loading, login, dashboard, view
    const [activeTab, setActiveTab] = useState('overview');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [loginData, setLoginData] = useState({ username: '', password: '' });
    const [formData, setFormData] = useState({
        fullname: '',
        phone: '',
        phone2: '',
        telephone: '(02)779-28690 | (044)324-7076',
        position: '',
        company: 'Primetech Oil, Incorporated.',
        area: 'NCR',
        email: '',
        website: 'www.pertua.com',
        address: '35 Santo Niño Street, Barangay San Antonio, Quezon City, 1105. Metro Manila',
        profileImage: null,
        oldId: ''
    });
    const [qrValue, setQrValue] = useState('');
    const [qrStep, setQrStep] = useState('form'); // form, generating, success
    const [phoneModal, setPhoneModal] = useState({ isOpen: false, numbers: [] });

    // Check if we are in "view scan" mode or authorized
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const mode = params.get('mode');
        if (mode === 'scan') {
            const email = params.get('email');
            const data = {
                fullname: params.get('fullname') || 'N/A',
                phone: params.get('phone') || 'N/A',
                telephone: params.get('telephone') || 'N/A',
                position: params.get('position') || 'N/A',
                company: params.get('company') || 'N/A',
                area: params.get('area') || 'N/A',
                email: email || 'N/A',
                website: params.get('website') || 'www.pertua.com',
                address: params.get('address') || 'N/A',
                profileImage: null
            };
            setFormData(data);
            const userId = params.get('id');
            // email is already declared above

            setStep('view');

            // Fetch full profile from Supabase
            if (userId || email) {
                let query = supabase.from('users').select('*');
                if (userId) {
                    query = query.eq('id', userId);
                } else {
                    query = query.eq('email', email);
                }

                query.single().then(({ data, error }) => {
                    if (!error && data) {
                        setFormData({
                            fullname: data.fullname || 'N/A',
                            phone: data.phone || 'N/A',
                            phone2: '', // phone contains both if they exist
                            telephone: data.telephone || 'N/A',
                            position: data.position || 'N/A',
                            company: data.company || 'N/A',
                            area: data.area || 'NCR',
                            email: data.email || 'N/A',
                            website: data.website || 'www.pertua.com',
                            address: data.address || 'N/A',
                            profileImage: data.profile_image_url || null,
                            status: data.status || 'Active',
                        });

                        // Record Scan Performance Record (New Table Tracking)
                        // Record Scan Performance Record (New Table Tracking) - 30 min cooldown per device
                        const scanKey = `pertua_scanned_${data.id}`;
                        const lastScanned = localStorage.getItem(scanKey);
                        const now = Date.now();
                        const cooldownMs = 30 * 60 * 1000; // 30 minutes

                        // Check if we should record a new scan
                        let shouldRecord = false;

                        if (!lastScanned) {
                            shouldRecord = true;
                        } else {
                            const lastTime = parseInt(lastScanned, 10);
                            // If it's the old 'true' string or invalid, reset timer to now (don't count) to prevent double count
                            if (isNaN(lastTime)) {
                                localStorage.setItem(scanKey, now.toString());
                            } else if (now - lastTime > cooldownMs) {
                                shouldRecord = true;
                            }
                        }

                        if (shouldRecord) {
                            supabase
                                .from('scans')
                                .insert({ user_id: data.id })
                                .then(({ error: scanErr }) => {
                                    if (!scanErr) {
                                        localStorage.setItem(scanKey, now.toString());
                                    } else {
                                        console.error('Scan log error:', scanErr);
                                    }
                                });
                        }
                    }
                });
            }
        } else {
            // Check local storage for session? (Optional)
            const savedUser = localStorage.getItem('pertua_admin');
            if (savedUser) {
                setIsLoggedIn(true);
                setStep('dashboard');
            } else {
                setStep('login');
            }
        }
    }, []);

    const handleLoginChange = (e) => {
        setLoginData({ ...loginData, [e.target.name]: e.target.value });
    };

    const handleLoginSubmit = (e) => {
        e.preventDefault();
        if (loginData.username === 'pertua' && loginData.password === 'poi123poi') {
            setIsLoggedIn(true);
            setStep('dashboard');
            localStorage.setItem('pertua_admin', 'true');
        } else {
            alert('Invalid credentials. Access Denied.');
        }
    };

    const handleLogout = () => {
        setIsLoggedIn(false);
        setStep('login');
        localStorage.removeItem('pertua_admin');
    };

    const iconCache = {};
    const loadIcon = (src) => {
        if (iconCache[src]) return Promise.resolve(iconCache[src]);
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                iconCache[src] = img;
                resolve(img);
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    };

    const generateCardDataURL = React.useCallback(async () => {
        await document.fonts.ready;
        const qrCanvas = document.getElementById('qr-code-canvas');
        if (!qrCanvas) return null;

        const cardCanvas = document.createElement('canvas');
        const ctx = cardCanvas.getContext('2d');
        cardCanvas.width = 1050;
        cardCanvas.height = 600;

        const bgTemplate = new Image();
        bgTemplate.src = '/final_front.svg';
        await new Promise(r => bgTemplate.onload = r);
        ctx.drawImage(bgTemplate, 0, 0, cardCanvas.width, cardCanvas.height);

        // Global Alignment
        const contentX = 470; // Shifted further left
        const maxTextWidth = 540;

        // Name Styling
        ctx.textAlign = 'left';
        ctx.fillStyle = '#034929';

        // Auto-scale Name
        let nameFontSize = 44;
        ctx.font = `700 ${nameFontSize}px "Poppins"`;
        while (ctx.measureText(formData.fullname.toUpperCase()).width > maxTextWidth && nameFontSize > 20) {
            nameFontSize--;
            ctx.font = `700 ${nameFontSize}px "Poppins"`;
        }

        const nameY = 185;
        ctx.fillText(formData.fullname.toUpperCase(), contentX, nameY);

        // Position Styling
        const posY = 230;

        // Draw Slanted Stripes (Grey, Red, Green)
        const drawStripe = (x, color) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x, posY - 24);
            ctx.lineTo(x + 10, posY - 24);
            ctx.lineTo(x + 2, posY);
            ctx.lineTo(x - 8, posY);
            ctx.closePath();
            ctx.fill();
        };

        drawStripe(contentX, '#e2e8f0'); // Grey
        drawStripe(contentX + 15, '#ce2228'); // Red
        drawStripe(contentX + 30, '#034929'); // Green

        ctx.fillStyle = '#035d34';

        // Auto-scale Position
        let posFontSize = 34;
        ctx.font = `700 ${posFontSize}px "Poppins"`;
        while (ctx.measureText(formData.position.toUpperCase()).width > (maxTextWidth - 50) && posFontSize > 16) {
            posFontSize--;
            ctx.font = `700 ${posFontSize}px "Poppins"`;
        }

        ctx.fillText(formData.position.toUpperCase(), contentX + 50, posY);

        // Contact Styling
        ctx.font = '600 22px "Open Sans"';
        ctx.fillStyle = '#034929';

        let currentY = 265; // Moved up slightly
        const spacing = 45; // Tighter spacing
        const iconX = 470;
        const textIndent = 45;

        const iconImages = {
            email: await loadIcon('/email_icon.svg'),
            mobile: await loadIcon('/mobile_icon.svg'),
            telephone: await loadIcon('/telephone_icon.svg'),
            website: await loadIcon('/website_icon.svg'),
            location: await loadIcon('/location_icon.svg')
        };

        const drawIcon = (type, x, y) => {
            const img = iconImages[type];
            if (img) {
                const size = 32;
                ctx.drawImage(img, x, y - 24, size, size);
            }
        };

        // Email
        drawIcon('email', iconX, currentY);
        ctx.fillText(formData.email, iconX + textIndent, currentY);
        currentY += spacing;

        // Mobile
        drawIcon('mobile', iconX, currentY);
        const mobileText = formData.phone2 ? `${formatPhoneNumber(formData.phone)} | ${formatPhoneNumber(formData.phone2)}` : formatPhoneNumber(formData.phone);
        ctx.fillText(mobileText, iconX + textIndent, currentY);
        currentY += spacing;

        // Telephone
        if (formData.telephone) {
            drawIcon('telephone', iconX, currentY);
            ctx.fillText(formData.telephone, iconX + textIndent, currentY);
            currentY += spacing;
        }

        // Website
        drawIcon('website', iconX, currentY);
        ctx.fillText(formData.website, iconX + textIndent, currentY);
        currentY += spacing;

        // Address - Specific styling for long addresses
        ctx.font = '600 19px "Open Sans"'; // Reduced font size for address
        drawIcon('location', iconX, currentY);
        const words = formData.address.split(' ');
        let line = '';
        let adsY = currentY;

        for (let n = 0; n < words.length; n++) {
            let testLine = line + words[n] + ' ';
            let metrics = ctx.measureText(testLine);
            let testWidth = metrics.width;
            if (testWidth > 500 && n > 0) {
                ctx.fillText(line, iconX + textIndent, adsY);
                line = words[n] + ' ';
                adsY += 24;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, iconX + textIndent, adsY);

        // Profile picture drawing removed from card (only for verification page)
        // to preserve original card structure.

        // QR Code Positioning (Restored to original coordinates)
        const qrSize = 280;
        const qrX = 70;
        const qrY = 155;
        ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

        return cardCanvas.toDataURL('image/png');
    }, [formData, formatPhoneNumber]);

    const downloadBack = () => {
        const link = document.createElement('a');
        link.download = `pertua-card-back.png`;
        link.href = '/back_card.svg'; // Use SVG source but user might want PNG. 
        // Direct SVG download usually fine, but let's provide the rasterized version via canvas if we want consistency?
        // For now, linking the static file is simplest as it's just the back. 
        // Wait, 'href' to svg means they download svg. 
        // Code below just clicks the link.
        link.href = '/back_card.svg';
        link.click();
    };

    const downloadPDF = async () => {
        const frontDataUrl = await generateCardDataURL();
        if (!frontDataUrl) return;

        // For PDF back, we need to rasterize the SVG back too or add it as image
        // Adding SVG to jsPDF is tricky without canvg. 
        // Let's draw back to canvas to get PNG data URL
        const backCanvas = document.createElement('canvas');
        backCanvas.width = 1050;
        backCanvas.height = 600;
        const bCtx = backCanvas.getContext('2d');
        const backImg = new Image();
        backImg.src = '/back_card.svg';
        await new Promise(r => backImg.onload = r);
        bCtx.drawImage(backImg, 0, 0, 1050, 600);
        const backDataUrl = backCanvas.toDataURL('image/png');

        const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85, 55] });
        doc.addImage(frontDataUrl, 'PNG', 0, 0, 85, 55);
        doc.addPage([85, 55], 'landscape');
        doc.addImage(backDataUrl, 'PNG', 0, 0, 85, 55);
        doc.save(`pertua-card-${formData.fullname.replace(/\s+/g, '-')}.pdf`);
    };

    const downloadQR = async (format = 'png') => {
        const dataUrl = await generateCardDataURL();
        if (!dataUrl) return;
        const link = document.createElement('a');
        link.download = `pertua-card-${formData.fullname.replace(/\s+/g, '-')}.${format}`;
        link.href = dataUrl;
        link.click();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setQrStep('generating');

        try {
            // 1. Upload Images to Supabase Storage
            const timestamp = Date.now();
            const emailSlug = formData.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');

            let profileImageUrl = null;
            if (formData.profileImage && formData.profileImage.startsWith('data:')) {
                const fileName = `profile_${emailSlug}_${timestamp}.png`;
                profileImageUrl = await uploadImage(formData.profileImage, fileName);
            }

            // Generate the Card Data URL first (it needs the QR canvas)
            // But we need the QR URL first to draw the QR canvas
            const baseUrl = window.location.origin + window.location.pathname;
            const cleanDataForUrl = {
                mode: 'scan',
                fullname: formData.fullname,
                phone: formData.phone,
                position: formData.position,
                company: formData.company,
                area: formData.area,
                email: formData.email,
                website: formData.website,
                address: formData.address,
                telephone: formData.telephone
            };
            const params = new URLSearchParams(cleanDataForUrl);
            const qrUrl = `${baseUrl}?${params.toString()}`;
            setQrValue(qrUrl);

            // Wait for QR to render and then generate card image
            await new Promise(r => setTimeout(r, 500));
            let cardImageData = await generateCardDataURL();

            let qrImageUrl = null;
            if (cardImageData) {
                const fileName = `qr_card_${emailSlug}_${timestamp}.png`;
                qrImageUrl = await uploadImage(cardImageData, fileName);
            }

            // 2. Save Data to Supabase (Insert a new record)
            const fullPhone = formData.phone2 ? `${formData.phone} | ${formData.phone2}` : formData.phone;

            const insertData = {
                fullname: formData.fullname,
                phone: fullPhone,
                telephone: formData.telephone,
                position: formData.position,
                company: formData.company,
                area: formData.area,
                email: formData.email,
                website: formData.website,
                address: formData.address,
                profile_image_url: profileImageUrl || formData.profileImage,
                status: 'Active'
            };

            // If an old ID was provided, use it so the printed QR code works
            if (formData.oldId && formData.oldId.trim() !== '') {
                insertData.id = formData.oldId.trim();
            }

            const { data: newUser, error: dbError } = await supabase
                .from('users')
                .insert(insertData)
                .select()
                .single();

            if (dbError) throw dbError;

            // 3. Now that we have an ID, we can generate the final QR and Card Image
            // baseUrl is already declared above
            const qrParams = new URLSearchParams({
                mode: 'scan',
                id: newUser.id,
                fullname: formData.fullname
            });
            const finalQrUrl = `${baseUrl}?${qrParams.toString()}`;
            setQrValue(finalQrUrl);

            // Wait for QR to render and then generate card image
            await new Promise(r => setTimeout(r, 800));
            cardImageData = await generateCardDataURL();

            if (cardImageData) {
                const fileName = `qr_card_${newUser.id}_${timestamp}.png`;
                const qrImageUrl = await uploadImage(cardImageData, fileName);

                // Update record with the generated card image
                await supabase
                    .from('users')
                    .update({ qr_image_url: qrImageUrl })
                    .eq('id', newUser.id);
            }

            setQrStep('success');
        } catch (error) {
            console.error('Submission error:', error);
            alert('Error saving data: ' + error.message);
            setQrStep('form');
        }
    };

    return (
        <>
            <AnimatePresence mode="wait">
                {step === 'login' && (
                    <div key="login-root" className="login-page">
                        <div className="login-blob login-blob-1"></div>
                        <div className="login-blob login-blob-2"></div>

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className="login-card"
                        >
                            <div className="login-header">
                                <img src="/login_logo.svg" alt="Pertua" />
                                <h1>ADMIN ACCESS</h1>
                                <p>Enter your credentials to manage the ecosystem</p>
                            </div>

                            <form onSubmit={handleLoginSubmit}>
                                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', marginBottom: '0.5rem', color: '#94a3b8', letterSpacing: '0.05em' }}>USER NAME</label>
                                    <input
                                        type="text"
                                        name="username"
                                        className="form-input"
                                        required
                                        value={loginData.username}
                                        onChange={handleLoginChange}
                                        placeholder="Enter your username"
                                    />
                                </div>
                                <div className="form-group" style={{ marginBottom: '2rem' }}>
                                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', marginBottom: '0.5rem', color: '#94a3b8', letterSpacing: '0.05em' }}>PASSWORD</label>
                                    <input
                                        type="password"
                                        name="password"
                                        className="form-input"
                                        required
                                        value={loginData.password}
                                        onChange={handleLoginChange}
                                        placeholder="••••••••"
                                    />
                                </div>
                                <button type="submit" className="btn login-btn">
                                    SIGN IN
                                </button>
                            </form>

                            <div style={{ marginTop: '2.5rem', textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '1.5rem' }}>
                                <p style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '600' }}>
                                    © 2026 PRIMETECH OIL, INC.
                                </p>
                            </div>
                        </motion.div>
                    </div>
                )}

                {step === 'dashboard' && isLoggedIn && (
                    <div key="dashboard-root" className="dashboard-layout">
                        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
                        <main className="main-content">
                            {activeTab === 'overview' && <Overview />}
                            {activeTab === 'generator' && (
                                <QRGenerator
                                    formData={formData}
                                    setFormData={setFormData}
                                    handleSubmit={handleSubmit}
                                    step={qrStep}
                                    setStep={setQrStep}
                                    qrValue={qrValue}
                                    generateCardDataURL={generateCardDataURL}
                                    downloadPDF={downloadPDF}
                                    downloadQR={downloadQR}
                                    downloadBack={downloadBack}
                                />
                            )}
                            {activeTab === 'users' && <UserManagement />}
                            {activeTab === 'id-creation' && <IDCreator />}
                        </main>
                    </div>
                )}

                {step === 'view' && (
                    <div style={{
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1rem',
                        background: 'radial-gradient(circle at 0% 0%, #ffffff 0%, #f1f5f9 50%, #e2e8f0 100%)',
                        fontFamily: 'var(--font-main)',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        {/* Decorative Background Elements */}
                        <div style={{ position: 'absolute', top: '-100px', left: '-100px', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(26, 74, 58, 0.05)', filter: 'blur(80px)' }}></div>
                        <div style={{ position: 'absolute', bottom: '-100px', right: '-100px', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(206, 34, 40, 0.05)', filter: 'blur(80px)' }}></div>

                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            className="glass-card"
                            style={{
                                width: '100%',
                                maxWidth: '650px',
                                overflow: 'hidden',
                                position: 'relative',
                                zIndex: 1,
                                backgroundColor: 'white',
                                borderRadius: '24px',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
                                padding: '0'
                            }}
                        >
                            {/* Cover Photo */}
                            <div style={{
                                width: '100%',
                                height: '180px',
                                position: 'relative',
                                overflow: 'hidden',
                                background: 'linear-gradient(45deg, #1a4a3a, #ce2228)'
                            }}>
                                <img
                                    src="/Pertua Wallpaper.png"
                                    alt="Cover"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }}
                                />
                                <div style={{ position: 'absolute', top: '1rem', right: '1rem' }}>
                                    <div style={{
                                        background: 'rgba(255,255,255,0.2)',
                                        backdropFilter: 'blur(8px)',
                                        padding: '0.5rem',
                                        borderRadius: '50%',
                                        color: 'white',
                                        border: '1px solid rgba(255,255,255,0.3)'
                                    }}>
                                        <Shield size={20} />
                                    </div>
                                </div>
                            </div>

                            <div className="profile-body" style={{ padding: '0 2.5rem 3rem', position: 'relative' }}>
                                {/* Profile Header Section */}
                                <div className="profile-header-meta">
                                    {/* Overlapping Profile Picture */}
                                    <div className="profile-avatar-wrapper">
                                        <div className="profile-avatar" style={{
                                            filter: formData.status === 'Deactivated' ? 'grayscale(0.8) blur(5px)' : 'none',
                                        }}>
                                            {formData.profileImage ? (
                                                <img
                                                    src={formData.profileImage}
                                                    alt="Profile"
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <User size={80} color="#cbd5e1" />
                                            )}
                                        </div>

                                        {formData.status === 'Deactivated' && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '50%',
                                                left: '50%',
                                                transform: 'translate(-50%, -50%)',
                                                background: '#ce2228',
                                                color: 'white',
                                                padding: '0.5rem 1.25rem',
                                                borderRadius: '2rem',
                                                fontWeight: '900',
                                                fontSize: '0.85rem',
                                                letterSpacing: '0.1em',
                                                boxShadow: '0 10px 20px rgba(206, 34, 40, 0.3)',
                                                zIndex: 10,
                                                border: '2px solid white'
                                            }}>
                                                EXPIRED
                                            </div>
                                        )}

                                        <motion.div
                                            initial={{ scale: 0 }}
                                            animate={{ scale: 1 }}
                                            transition={{ delay: 0.5, type: 'spring' }}
                                            style={{
                                                position: 'absolute',
                                                bottom: '15px',
                                                right: '15px',
                                                background: formData.status === 'Deactivated' ? '#ce2228' : '#10b981',
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '50%',
                                                border: '4px solid white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'white',
                                                boxShadow: '0 4px 10px rgba(0,0,0, 0.1)'
                                            }}
                                        >
                                            {formData.status === 'Deactivated' ? <ShieldOff size={18} strokeWidth={2.5} /> : <Check size={18} strokeWidth={4} />}
                                        </motion.div>
                                    </div>

                                    <div className="profile-details">
                                        <h1 style={{
                                            fontFamily: 'var(--font-display)',
                                            fontSize: '2.5rem',
                                            fontWeight: '800',
                                            color: 'var(--text-main)',
                                            marginBottom: '0.5rem',
                                            letterSpacing: '-0.02em',
                                            lineHeight: 1.1
                                        }}>
                                            {formData.fullname}
                                        </h1>
                                        <p style={{
                                            fontFamily: 'var(--font-main)',
                                            fontSize: '1.125rem',
                                            color: 'var(--secondary)',
                                            fontWeight: '600',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em',
                                            marginBottom: '1.25rem'
                                        }}>
                                            {formData.position}
                                        </p>
                                        <div style={{
                                            display: 'flex',
                                            gap: '0.75rem',
                                            flexWrap: 'wrap',
                                            filter: formData.status === 'Deactivated' ? 'blur(2px)' : 'none',
                                            pointerEvents: formData.status === 'Deactivated' ? 'none' : 'auto',
                                        }}>
                                            <div style={{
                                                background: '#f1f5f9',
                                                padding: '0.4rem 1rem',
                                                borderRadius: '2rem',
                                                fontSize: '0.8rem',
                                                fontWeight: '700',
                                                color: '#64748b',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '0.5rem'
                                            }}>
                                                <Building2 size={14} /> {formData.company}
                                            </div>
                                            {formData.area && (
                                                <div style={{
                                                    background: '#f1f5f9',
                                                    padding: '0.4rem 1rem',
                                                    borderRadius: '2rem',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '700',
                                                    color: '#64748b',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.5rem'
                                                }}>
                                                    <MapPin size={14} /> {formData.area}
                                                </div>
                                            )}
                                            <a
                                                href={getMapLink(formData.address)}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    background: '#f1f5f9',
                                                    padding: '0.4rem 1rem',
                                                    borderRadius: '2rem',
                                                    fontSize: '0.8rem',
                                                    fontWeight: '700',
                                                    color: 'var(--primary)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.5rem',
                                                    textDecoration: 'none',
                                                    transition: 'all 0.2s'
                                                }}
                                                onMouseOver={e => {
                                                    e.currentTarget.style.background = '#e2e8f0';
                                                    e.currentTarget.style.transform = 'translateY(-1px)';
                                                }}
                                                onMouseOut={e => {
                                                    e.currentTarget.style.background = '#f1f5f9';
                                                    e.currentTarget.style.transform = 'translateY(0)';
                                                }}
                                            >
                                                <MapPin size={14} /> {formData.address.split(',')[0]}
                                            </a>
                                        </div>
                                    </div>
                                </div>

                                {/* Contact Grid */}
                                <div className="contact-grid" style={{
                                    filter: formData.status === 'Deactivated' ? 'grayscale(0.8) blur(3px)' : 'none',
                                    pointerEvents: formData.status === 'Deactivated' ? 'none' : 'auto',
                                    opacity: formData.status === 'Deactivated' ? 0.7 : 1,
                                    transition: 'all 0.5s ease'
                                }}>
                                    <InfoChip
                                        icon={<Phone size={18} />}
                                        label="Mobile Number"
                                        value={formatPhoneNumber(formData.phone)}
                                        action={`tel:${formData.phone}`}
                                        onMultiClick={(nums) => setPhoneModal({ isOpen: true, numbers: nums })}
                                    />
                                    <InfoChip
                                        icon={<Mail size={18} />}
                                        label="Email Address"
                                        value={formData.email}
                                        action={`mailto:${formData.email}`}
                                    />
                                    <InfoChip
                                        icon={<Globe size={18} />}
                                        label="Official Website"
                                        value={formData.website}
                                        action={`https://${formData.website.replace('https://', '').replace('http://', '')}`}
                                    />
                                    {formData.telephone && (
                                        <InfoChip
                                            icon={<PhoneIncoming size={18} />}
                                            label="Corporate Line"
                                            value={formData.telephone}
                                            action={`tel:${formData.telephone}`}
                                            onMultiClick={(nums) => setPhoneModal({ isOpen: true, numbers: nums })}
                                        />
                                    )}
                                    <InfoChip
                                        icon={<MapPin size={18} />}
                                        label="Office Address"
                                        value={formData.address}
                                        action={getMapLink(formData.address)}
                                    />
                                </div>

                                {/* Social Media Links */}
                                <div className="social-bar" style={{
                                    background: '#f8fafc',
                                    padding: '1.5rem',
                                    borderRadius: '20px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    marginBottom: '2.5rem',
                                    filter: formData.status === 'Deactivated' ? 'grayscale(1) blur(3px)' : 'none',
                                    pointerEvents: formData.status === 'Deactivated' ? 'none' : 'auto',
                                    opacity: formData.status === 'Deactivated' ? 0.6 : 1,
                                    transition: 'all 0.5s ease'
                                }}>
                                    <span style={{ fontWeight: '800', fontSize: '0.85rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Connect with Pertua</span>
                                    <div style={{ display: 'flex', gap: '1.25rem' }}>
                                        <a href="https://www.facebook.com/pertuatech" target="_blank" rel="noopener noreferrer" style={{ transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.2)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                            <img src="/facebook.svg" alt="Facebook" style={{ width: '28px', height: '28px' }} />
                                        </a>
                                        <a href="https://www.instagram.com/pertuaoil" target="_blank" rel="noopener noreferrer" style={{ transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.2)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                            <img src="/instagram.svg" alt="Instagram" style={{ width: '28px', height: '28px' }} />
                                        </a>
                                        <a href="https://www.tiktok.com/@pertua.oil" target="_blank" rel="noopener noreferrer" style={{ transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.2)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                            <img src="/tiktok.svg" alt="TikTok" style={{ width: '28px', height: '28px' }} />
                                        </a>
                                        <a href="https://www.youtube.com/@pertuaoil" target="_blank" rel="noopener noreferrer" style={{ transition: 'transform 0.2s' }} onMouseOver={e => e.currentTarget.style.transform = 'scale(1.2)'} onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}>
                                            <img src="/youtube.svg" alt="YouTube" style={{ width: '28px', height: '28px' }} />
                                        </a>
                                    </div>
                                </div>

                                {/* Footer Logo */}
                                <div style={{ textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '2.5rem' }}>
                                    <img src="/card-front.png" alt="Pertua" style={{ height: '50px', marginBottom: '1rem' }} />
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: '350px', margin: '0 auto', lineHeight: 1.6, fontWeight: '500' }}>
                                        Authenticated Pertua Personnel Verification<br />
                                        © Primetech Oil, Incorporated. 2026
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Phone Selection Modal */}
            <AnimatePresence>
                {phoneModal.isOpen && (
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(15, 23, 42, 0.6)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.5rem',
                        zIndex: 9999
                    }} onClick={() => setPhoneModal({ isOpen: false, numbers: [] })}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            style={{
                                background: 'white',
                                borderRadius: '1.5rem',
                                width: '100%',
                                maxWidth: '400px',
                                padding: '2rem',
                                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
                            }}
                            onClick={e => e.stopPropagation()}
                        >
                            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                                <div style={{
                                    width: '60px',
                                    height: '60px',
                                    background: 'rgba(26, 74, 58, 0.1)',
                                    color: 'var(--primary)',
                                    borderRadius: '50%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto 1rem'
                                }}>
                                    <Phone size={28} />
                                </div>
                                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)' }}>Select Phone Number</h3>
                                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Tap a number below to start the call</p>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {phoneModal.numbers.map((num, i) => (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            window.location.href = `tel:${num.replace(/\s/g, '')}`;
                                            setPhoneModal({ isOpen: false, numbers: [] });
                                        }}
                                        style={{
                                            padding: '1.25rem',
                                            background: '#f8fafc',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '1rem',
                                            fontSize: '1rem',
                                            fontWeight: '700',
                                            color: 'var(--primary)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s',
                                            border: '1px solid #e2e8f0'
                                        }}
                                        onMouseOver={e => e.currentTarget.style.background = '#f1f5f9'}
                                        onMouseOut={e => e.currentTarget.style.background = '#f8fafc'}
                                    >
                                        {num}
                                        <Send size={16} style={{ opacity: 0.5 }} />
                                    </button>
                                ))}
                                <button
                                    onClick={() => setPhoneModal({ isOpen: false, numbers: [] })}
                                    style={{
                                        marginTop: '0.5rem',
                                        padding: '1rem',
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#64748b',
                                        fontWeight: '600',
                                        cursor: 'pointer'
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}

export default App;
