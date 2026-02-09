
import React, { useState, useEffect, useRef } from 'react';
import { Shield, ArrowLeft, CheckCircle2, User, Phone, MapPin, CreditCard, Share2, Download, ZoomIn, ZoomOut, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Sliders, RefreshCw, X, FileDown, Image as ImageIcon, Minimize2, Maximize2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { jsPDF } from 'jspdf';

const IDCreator = () => {
    const [step, setStep] = useState('form'); // form, generating, success
    const [activeSide, setActiveSide] = useState('front'); // front, back
    const [previewUrl, setPreviewUrl] = useState(null);
    const [showDownloadModal, setShowDownloadModal] = useState(false);
    const canvasRef = useRef(null);

    const [idData, setIdData] = useState({
        fullname: '',
        position: '',
        idNo: '',
        sss: '',
        philhealth: '',
        pagibig: '',
        tin: '',
        emergencyName: '',
        emergencyContact: '',
        address: '',
        profileImage: null
    });

    const handleChange = (e) => {
        setIdData({ ...idData, [e.target.name]: e.target.value });
    };

    const [imgState, setImgState] = useState({ x: 0, y: 0, scale: 1 });
    const [sigState, setSigState] = useState({ x: 0, y: 0, scale: 1 });
    const [showControls, setShowControls] = useState(false);
    const [activeAdjust, setActiveAdjust] = useState('photo'); // 'photo' or 'signature'

    const handleImageChange = (e, field) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (field === 'profileImage') {
                    setIdData(prev => ({ ...prev, profileImage: reader.result }));
                    setImgState({ x: 0, y: 0, scale: 1 });
                    setShowControls(true);
                    setActiveAdjust('photo');
                } else if (field === 'signatureImage') {
                    setIdData(prev => ({ ...prev, [field]: reader.result }));
                    setSigState({ x: 0, y: 0, scale: 1 });
                    setShowControls(true);
                    setActiveAdjust('signature');
                } else {
                    setIdData(prev => ({ ...prev, [field]: reader.result }));
                }
            };
            reader.readAsDataURL(file);
        }
    };

    // Manual adjustment handlers
    const adjustScale = (delta) => {
        if (activeAdjust === 'photo') {
            setImgState(prev => ({ ...prev, scale: Math.max(0.1, prev.scale + delta) }));
        } else {
            setSigState(prev => ({ ...prev, scale: Math.max(0.1, prev.scale + delta) }));
        }
    };

    const adjustPosition = (dx, dy) => {
        if (activeAdjust === 'photo') {
            setImgState(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        } else {
            setSigState(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        }
    };

    const resetImage = () => {
        if (activeAdjust === 'photo') {
            setImgState({ x: 0, y: 0, scale: 1 });
        } else {
            setSigState({ x: 0, y: 0, scale: 1 });
        }
    };

    const DpadStyle = {
        background: '#334155',
        border: 'none',
        borderRadius: '0.5rem',
        width: '42px',
        height: '42px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    };

    const ZoomButtonStyle = {
        flex: 1,
        background: '#334155',
        border: 'none',
        borderRadius: '0.75rem',
        padding: '0.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        color: 'white',
        fontWeight: '700',
        fontSize: '0.875rem',
        cursor: 'pointer',
        transition: 'all 0.2s',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
    };

    const generateIDCanvas = async (side) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Settings based on typical ID card aspect ratio, high res
        // Assuming the SVGs are landscape. If portrait, we swap.
        // Reference images look Portrait (Vertical).
        canvas.width = 638; // 2.125 inch * 300 dpi
        canvas.height = 1012; // 3.37 inch * 300 dpi (roughly CR80 size portrait)

        // Load Background
        const bgImg = new Image();
        bgImg.src = side === 'front' ? '/id_images/new_front.png' : '/id_images/BACK ID.svg';
        await new Promise(resolve => {
            bgImg.onload = resolve;
            bgImg.onerror = resolve; // Continue even if missing to show white
            // In case path is wrong or needs adjusting
        });

        // Draw Background Base
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';



        if (side === 'front') {
            // -- FRONT RENDER LOGIC --

            // 1. Profile Picture (Draw FIRST so it is behind the ID template)
            if (idData.profileImage) {
                const photoSize = 500; // Increased size to cover gaps
                const photoX = canvas.width / 2 - photoSize / 2;
                const photoY = 245;

                // Create circular clipping path - REMOVED to let overlay mask the photo
                ctx.save();
                // ctx.beginPath();
                // ctx.arc(canvas.width / 2, photoY + photoSize / 2, photoSize / 2, 0, Math.PI * 2);
                // ctx.closePath();
                // ctx.clip();

                const profileImg = new Image();
                profileImg.src = idData.profileImage;
                await new Promise(r => profileImg.onload = r);

                // Draw image with state transforms
                // Base positioning: centered
                // We apply the imgState.x, imgState.y, and imgState.scale

                // Calculate base dimensions to cover the area
                const baseScale = Math.max(photoSize / profileImg.width, photoSize / profileImg.height);
                const finalScale = baseScale * imgState.scale;

                const w = profileImg.width * finalScale;
                const h = profileImg.height * finalScale;

                // Centered coordinates + offsets
                // Center of the photo area is: (canvas.width/2, photoY + photoSize/2)
                const cx = canvas.width / 2;
                const cy = photoY + photoSize / 2;

                const x = cx - w / 2 + imgState.x;
                const y = cy - h / 2 + imgState.y;

                ctx.drawImage(profileImg, x, y, w, h);

                ctx.restore();
            }

            // 2. Draw ID Template (Overlay)
            try {
                ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
            } catch (e) {
                console.error("Error drawing background", e);
            }

            // 3. Border Overlay (Optional, keep if needed for extra crispness)
            const borderImg = new Image();
            borderImg.src = '/id_images/border.png';
            await new Promise(resolve => {
                borderImg.onload = resolve;
                borderImg.onerror = resolve;
            });

            if (borderImg.naturalWidth > 0) {
                const imgRatio = borderImg.naturalWidth / borderImg.naturalHeight;
                const canvasRatio = canvas.width / canvas.height;

                // User requested "exactly as the size of the front id".
                // We check if the image aspect ratio matches the ID card (Portrait)
                // to decide if we stretch it to full canvas or center it as a photo frame.
                // ID Ratio ~0.63. Square ~1.0.
                if (Math.abs(imgRatio - canvasRatio) < 0.25) {
                    ctx.drawImage(borderImg, 0, 0, canvas.width, canvas.height);
                } else {
                    // Fallback: If it's a square border, position it around the photo
                    const borderSize = 340;
                    const borderY = 260;
                    ctx.drawImage(borderImg, (canvas.width - borderSize) / 2, borderY, borderSize, borderSize);
                }
            }

            // 3.5 Signature (New)
            if (idData.signatureImage) {
                const sigImg = new Image();
                sigImg.src = idData.signatureImage;
                await new Promise(r => sigImg.onload = r);

                // Draw Signature centered above name
                // Guessing size/pos
                const sigW = 200;
                const sigH = 80; // Aspect ratio might vary, but constrain height
                const sigY = 720; // Adjusted down

                // Maintain aspect inside box and apply sigState
                const baseScale = Math.min(sigW / sigImg.width, sigH / sigImg.height);
                const finalScale = baseScale * sigState.scale;
                const w = sigImg.width * finalScale;
                const h = sigImg.height * finalScale;

                const x = canvas.width / 2 - w / 2 + sigState.x;
                const y = sigY - h / 2 + sigState.y;

                ctx.drawImage(sigImg, x, y, w, h);
            }

            // 4. Name
            ctx.textAlign = 'center';
            ctx.fillStyle = '#1e1e1e'; // Darker Black for Name
            ctx.font = '800 36px "Poppins", sans-serif';
            const nameY = 740; // Just above the line (approx 770)
            const nameText = idData.fullname.toUpperCase();
            ctx.fillText(nameText, canvas.width / 2, nameY);

            // Underline for Name - REMOVED (Template has line)
            // const nameMetrics = ctx.measureText(nameText);
            // const lineY = nameY + 25;
            // const lineX = canvas.width / 2 - (nameMetrics.width / 2) - 10;
            // const lineWidth = nameMetrics.width + 20;
            // ctx.fillStyle = '#1e1e1e';
            // ctx.fillRect(lineX, lineY, lineWidth, 3);

            // 5. Position
            ctx.font = '700 24px "Poppins", sans-serif'; // Increased size
            ctx.fillStyle = '#1f2937';
            const positionY = 785; // Closer to the line
            ctx.fillText(idData.position.toUpperCase(), canvas.width / 2, positionY);

            // 6. Employee No / ID No
            if (idData.idNo) {
                ctx.font = '700 18px "Poppins", sans-serif';
                ctx.fillStyle = '#1e1e1e';

                const idY = 840; // Below position
                const text = `EMPLOYEE NO. ${idData.idNo}`;

                // Draw grey pill
                const metrics = ctx.measureText(text);
                const paddingX = 20;
                const paddingY = 8;
                const pillHeight = 36;
                const pillWidth = metrics.width + paddingX * 2;

                ctx.fillStyle = '#a3a3a3'; // Grey from reference

                const pillX = canvas.width / 2 - pillWidth / 2;
                const pillY = idY - pillHeight / 2;

                // Sharp corners or slight radius? Reference looks like sharp rect.
                ctx.fillRect(pillX, pillY, pillWidth, pillHeight);

                ctx.fillStyle = '#000000'; // Black text on grey
                ctx.fillText(text, canvas.width / 2, idY);
            }

        } else {
            // -- BACK RENDER LOGIC --

            // Draw Background for Back side
            try {
                ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
            } catch (e) {
                console.error("Error drawing background", e);
            }
            // Reference:
            // Table at top with SSS, PhilHealth, Pagibig, TIN
            // Emergency Contact Box
            // Address Box
            // Disclaimer Text
            // Signature (static?)

            ctx.textAlign = 'left';
            ctx.fillStyle = '#000000';

            // Coordinates based on visual guess from 638x1012 canvas
            // Table top row (SSS) ~ Y=80
            // PhilHealth ~ Y=125
            // PagIbig ~ Y=170
            // TIN ~ Y=215

            const valueX = 350; // Start of value column - moved right to clear colon
            const startY = 85;
            const stepY = 43;

            ctx.font = '600 22px "Open Sans", sans-serif';
            ctx.fillText(idData.sss, valueX, startY);
            ctx.fillText(idData.philhealth, valueX, startY + stepY);
            ctx.fillText(idData.pagibig, valueX, startY + stepY * 2);
            ctx.fillText(idData.tin, valueX, startY + stepY * 3);

            // Emergency Contact (Center aligned usually)
            // "IN CASE OF EMERGENCY PLEASE NOTIFY:" is likely header
            // Name
            // Number

            const emergencyY = 345;
            ctx.textAlign = 'center';
            ctx.font = '700 28px "Poppins", sans-serif';
            ctx.fillStyle = '#000000';
            ctx.fillText(idData.emergencyName.toUpperCase(), canvas.width / 2, emergencyY);

            ctx.font = '600 24px "Open Sans", sans-serif';
            ctx.fillText(idData.emergencyContact, canvas.width / 2, emergencyY + 35);

            // Address
            // "If found, please return to:"
            const addressY = 510;
            const addressWidth = 480;

            // Simple text wrap for address
            ctx.font = '600 22px "Open Sans", sans-serif';
            const words = idData.address.toUpperCase().split(' ');
            let line = '';
            let currentY = addressY;

            // Check if address is null/empty
            if (idData.address) {
                for (let n = 0; n < words.length; n++) {
                    const testLine = line + words[n] + ' ';
                    const metrics = ctx.measureText(testLine);
                    if (metrics.width > addressWidth && n > 0) {
                        ctx.fillText(line, canvas.width / 2, currentY);
                        line = words[n] + ' ';
                        currentY += 28;
                    } else {
                        line = testLine;
                    }
                }
                ctx.fillText(line, canvas.width / 2, currentY);
            }

        }

        return canvas.toDataURL('image/png');
    };

    // Update preview when data changes or tab switches
    useEffect(() => {
        let isMounted = true;
        const render = async () => {
            await document.fonts.ready;
            const url = await generateIDCanvas(activeSide);
            if (isMounted) setPreviewUrl(url);
        };
        render();
        return () => { isMounted = false; };
    }, [idData, activeSide, imgState, sigState]);

    const handleDownload = async (side) => {
        const url = await generateIDCanvas(side);
        const link = document.createElement('a');
        link.download = `pertua_id_${side}_${idData.fullname.replace(/\s+/g, '_')}.png`;
        link.href = url;
        link.click();
    };

    const handleDownloadPDF = async () => {
        try {
            // Generate both sides
            const frontUrl = await generateIDCanvas('front');
            const backUrl = await generateIDCanvas('back');

            // Create PDF - ID card size portrait (638x1012 pixels = 53.98mm x 85.6mm)
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: [53.98, 85.6]
            });

            // Add front side
            pdf.addImage(frontUrl, 'PNG', 0, 0, 53.98, 85.6);

            // Add new page for back side
            pdf.addPage();
            pdf.addImage(backUrl, 'PNG', 0, 0, 53.98, 85.6);

            // Download
            pdf.save(`pertua_id_${idData.fullname.replace(/\s+/g, '_')}.pdf`);
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Error generating PDF. Please try downloading images individually.');
        }
    };

    return (
        <div className="animate-fade-in dash-form-container">
            <header style={{ marginBottom: '2.5rem' }}>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.5rem', letterSpacing: '-0.025em' }}>
                    Employee ID Creator
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Generate official Primetech/Pertua Employee IDs.</p>
            </header>

            <div className="generator-columns" style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '2rem', alignItems: 'start' }}>
                {/* Form Column */}
                <div className="glass-card" style={{ padding: '2rem', background: 'white', borderRadius: '1.25rem' }}>
                    <div style={{ marginBottom: '2rem' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#334155', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
                            Profile Details
                        </h3>

                        <div className="form-group full-width" style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#64748b' }}>Profile Photo</label>
                            <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                                <div style={{
                                    width: '100px',
                                    height: '100px',
                                    borderRadius: '50%',
                                    background: '#f8fafc',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    overflow: 'hidden',
                                    border: '2px solid #e2e8f0',
                                    boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)'
                                }}>
                                    {idData.profileImage ? (
                                        <img src={idData.profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : <User size={40} color="#cbd5e1" />}
                                </div>
                                <div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        id="id-pfp-upload"
                                        onChange={(e) => handleImageChange(e, 'profileImage')}
                                        style={{ display: 'none' }}
                                    />
                                    <label htmlFor="id-pfp-upload" className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex' }}>
                                        CHOOSE PHOTO
                                    </label>
                                    <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>Passport size / Square usually best.</p>
                                </div>
                            </div>

                            <div className="form-group full-width" style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#64748b' }}>Signature</label>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        id="id-sig-upload"
                                        onChange={(e) => handleImageChange(e, 'signatureImage')}
                                        style={{ display: 'none' }}
                                    />
                                    <label htmlFor="id-sig-upload" className="btn btn-secondary" style={{ width: '100%', padding: '0.75rem', fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', border: '1px dashed #cbd5e1', color: '#64748b' }}>
                                        {idData.signatureImage ? "CHANGE SIGNATURE" : "UPLOAD SIGNATURE (PNG)"}
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="form-grid">
                            <div className="form-group">
                                <label>Full Name</label>
                                <input name="fullname" className="form-input" placeholder="JUAN DELA CRUZ" value={idData.fullname} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Position</label>
                                <input name="position" className="form-input" placeholder="IT SPECIALIST" value={idData.position} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Employee ID No.</label>
                                <input name="idNo" className="form-input" placeholder="XX-XXX" value={idData.idNo} onChange={handleChange} />
                            </div>
                        </div>
                    </div>

                    <div style={{ marginBottom: '2rem' }}>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#334155', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
                            Government Numbers (Back)
                        </h3>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>SSS No.</label>
                                <input name="sss" className="form-input" placeholder="" value={idData.sss} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>PhilHealth No.</label>
                                <input name="philhealth" className="form-input" placeholder="" value={idData.philhealth} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Pag-IBIG No.</label>
                                <input name="pagibig" className="form-input" placeholder="" value={idData.pagibig} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>TIN No.</label>
                                <input name="tin" className="form-input" placeholder="" value={idData.tin} onChange={handleChange} />
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#334155', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.5rem' }}>
                            Emergency Contact
                        </h3>
                        <div className="form-grid">
                            <div className="form-group">
                                <label>Contact Name</label>
                                <input name="emergencyName" className="form-input" placeholder="JUAN DELA CRUZ" value={idData.emergencyName} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Contact Number</label>
                                <input name="emergencyContact" className="form-input" placeholder="+639 XXX XXX XXX" value={idData.emergencyContact} onChange={handleChange} />
                            </div>
                            <div className="form-group full-width">
                                <label>Address (If found return to)</label>
                                <textarea name="address" className="form-input" rows="3" placeholder="001 EXAMPLE STREET, BARANGAY EXAMPLE, METRO MANILA" value={idData.address} onChange={handleChange} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Preview Column */}
                <div style={{ position: 'sticky', top: '1rem', alignSelf: 'start', zIndex: 10, height: 'fit-content' }}>
                    <div className="glass-card" style={{ padding: '1.5rem', background: '#334155', color: 'white' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                            <h3 style={{ fontSize: '0.875rem', fontWeight: '700', letterSpacing: '0.05em' }}>ID PREVIEW</h3>
                            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', borderRadius: '0.5rem', padding: '0.25rem' }}>
                                <button
                                    onClick={() => setActiveSide('front')}
                                    style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '0.25rem',
                                        background: activeSide === 'front' ? 'white' : 'transparent',
                                        color: activeSide === 'front' ? '#334155' : 'white',
                                        fontWeight: '600',
                                        fontSize: '0.75rem',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    FRONT
                                </button>
                                <button
                                    onClick={() => setActiveSide('back')}
                                    style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '0.25rem',
                                        background: activeSide === 'back' ? 'white' : 'transparent',
                                        color: activeSide === 'back' ? '#334155' : 'white',
                                        fontWeight: '600',
                                        fontSize: '0.75rem',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    BACK
                                </button>
                            </div>
                        </div>

                        <div
                            style={{
                                background: '#f1f5f9',
                                borderRadius: '1rem',
                                padding: '1rem',
                                display: 'flex',
                                justifyContent: 'center',
                                minHeight: '400px',
                                alignItems: 'center',
                                overflow: 'hidden',
                                position: 'relative'
                            }}
                        >
                            {previewUrl ? (
                                <img
                                    src={previewUrl}
                                    alt="ID Preview"
                                    style={{
                                        maxWidth: '100%',
                                        maxHeight: '400px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                                        borderRadius: '8px',
                                        userSelect: 'none'
                                    }}
                                />
                            ) : (
                                <div className="loader" style={{ borderColor: '#cbd5e1', borderTopColor: '#334155' }}></div>
                            )}
                        </div>

                        {/* Edit Button - Above Download Button */}
                        {(idData.profileImage || idData.signatureImage) && (
                            <div style={{ marginTop: '1.5rem' }}>
                                <button
                                    onClick={() => {
                                        setShowControls(true);
                                        setIsMinimized(false);
                                    }}
                                    className="btn"
                                    style={{
                                        width: '100%',
                                        background: '#334155',
                                        color: 'white',
                                        justifyContent: 'center',
                                        fontWeight: '700',
                                        fontSize: '0.875rem',
                                        padding: '0.75rem',
                                        border: 'none',
                                        borderRadius: '0.75rem',
                                        boxShadow: '0 4px 12px rgba(51, 65, 85, 0.2)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem'
                                    }}
                                >
                                    <Sliders size={18} /> ADJUST IMAGE                                </button>
                            </div>
                        )}

                        <div style={{ marginTop: '1.5rem' }}>
                            <button
                                onClick={() => setShowDownloadModal(true)}
                                className="btn"
                                style={{
                                    width: '100%',
                                    background: 'white',
                                    color: '#0f172a',
                                    justifyContent: 'center',
                                    fontWeight: '700',
                                    fontSize: '1rem',
                                    padding: '0.875rem'
                                }}
                            >
                                <Download size={20} /> DOWNLOAD
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Download Modal */}
            {showDownloadModal && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0, 0, 0, 0.75)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '2rem'
                    }}
                    onClick={() => setShowDownloadModal(false)}
                >
                    <div
                        style={{
                            background: 'white',
                            borderRadius: '1.5rem',
                            maxWidth: '600px',
                            width: '100%',
                            maxHeight: '90vh',
                            overflow: 'auto',
                            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div style={{
                            padding: '2rem 2rem 1.5rem',
                            borderBottom: '1px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}>
                            <div>
                                <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#0f172a', marginBottom: '0.25rem' }}>
                                    Download ID Card
                                </h2>
                                <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
                                    Adjust images and download in your preferred format
                                </p>
                            </div>
                            <button
                                onClick={() => setShowDownloadModal(false)}
                                style={{
                                    background: '#f1f5f9',
                                    border: 'none',
                                    borderRadius: '0.5rem',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748b',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = '#e2e8f0';
                                    e.currentTarget.style.color = '#0f172a';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = '#f1f5f9';
                                    e.currentTarget.style.color = '#64748b';
                                }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div style={{ padding: '2rem' }}>
                            {/* Download Options */}
                            <div>
                                <h3 style={{
                                    fontSize: '0.875rem',
                                    fontWeight: '700',
                                    color: '#334155',
                                    marginBottom: '1rem',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>
                                    Download Options
                                </h3>
                                <div style={{ display: 'grid', gap: '0.75rem' }}>
                                    <button
                                        onClick={() => {
                                            handleDownload('front');
                                            setShowDownloadModal(false);
                                        }}
                                        style={{
                                            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                            border: 'none',
                                            borderRadius: '0.75rem',
                                            padding: '1rem 1.5rem',
                                            color: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.75rem',
                                            fontWeight: '700',
                                            fontSize: '1rem',
                                            transition: 'all 0.2s',
                                            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
                                        }}
                                    >
                                        <ImageIcon size={20} /> Download Front (PNG)
                                    </button>
                                    <button
                                        onClick={() => {
                                            handleDownload('back');
                                            setShowDownloadModal(false);
                                        }}
                                        style={{
                                            background: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
                                            border: 'none',
                                            borderRadius: '0.75rem',
                                            padding: '1rem 1.5rem',
                                            color: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.75rem',
                                            fontWeight: '700',
                                            fontSize: '1rem',
                                            transition: 'all 0.2s',
                                            boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(139, 92, 246, 0.4)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.3)';
                                        }}
                                    >
                                        <ImageIcon size={20} /> Download Back (PNG)
                                    </button>
                                    <button
                                        onClick={() => {
                                            handleDownloadPDF();
                                            setShowDownloadModal(false);
                                        }}
                                        style={{
                                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                            border: 'none',
                                            borderRadius: '0.75rem',
                                            padding: '1.25rem 1.5rem',
                                            color: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '0.75rem',
                                            fontWeight: '700',
                                            fontSize: '1.125rem',
                                            transition: 'all 0.2s',
                                            boxShadow: '0 6px 16px rgba(16, 185, 129, 0.4)'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-2px)';
                                            e.currentTarget.style.boxShadow = '0 8px 20px rgba(16, 185, 129, 0.5)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = '0 6px 16px rgba(16, 185, 129, 0.4)';
                                        }}
                                    >
                                        <FileDown size={22} /> Download Both (PDF)
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Floating Draggable Controller */}
            {showControls && (
                <motion.div
                    drag
                    dragMomentum={false}
                    initial={{ scale: 0.9, opacity: 0, x: 20, y: 20 }}
                    animate={{ scale: 1, opacity: 1 }}
                    style={{
                        position: 'fixed',
                        bottom: '2rem',
                        right: '2rem',
                        zIndex: 1000,
                        width: '320px',
                        background: 'white',
                        borderRadius: '1.5rem',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        border: '1px solid #e2e8f0',
                        overflow: 'hidden'
                    }}
                >
                    {/* Header/Handle */}
                    <div style={{
                        padding: '1rem 1.25rem',
                        background: '#f8fafc',
                        borderBottom: '1px solid #e2e8f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'grab'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }}></div>
                            <span style={{ fontWeight: '700', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Adjust Images
                            </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button
                                onClick={() => setShowControls(false)}
                                style={{ background: 'none', border: 'none', padding: '0.375rem', cursor: 'pointer', color: '#ef4444', borderRadius: '0.375rem', display: 'flex' }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#fef2f2'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>


                    <div style={{ padding: '1.5rem' }}>
                        {/* Tab Switcher */}
                        <div style={{
                            display: 'flex',
                            background: '#334155',
                            borderRadius: '0.75rem',
                            padding: '0.25rem',
                            marginBottom: '1.5rem',
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}>
                            {idData.profileImage && (
                                <button
                                    onClick={() => setActiveAdjust('photo')}
                                    style={{
                                        flex: 1,
                                        padding: '0.625rem',
                                        borderRadius: '0.5rem',
                                        border: 'none',
                                        background: activeAdjust === 'photo' ? 'rgba(255,255,255,0.1)' : 'transparent',
                                        color: 'white',
                                        fontWeight: '600',
                                        fontSize: '0.875rem',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.5rem',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    <ImageIcon size={16} /> Photo
                                </button>
                            )}
                            {idData.signatureImage && (
                                <button
                                    onClick={() => setActiveAdjust('signature')}
                                    style={{
                                        flex: 1,
                                        padding: '0.625rem',
                                        borderRadius: '0.5rem',
                                        border: 'none',
                                        background: activeAdjust === 'signature' ? 'rgba(255,255,255,0.1)' : 'transparent',
                                        color: 'white',
                                        fontWeight: '600',
                                        fontSize: '0.875rem',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '0.5rem',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    <Sliders size={16} /> Signature
                                </button>
                            )}
                        </div>

                        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                                Position
                            </label>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '0.5rem',
                                width: 'fit-content',
                                margin: '0 auto'
                            }}>
                                <div />
                                <button onClick={() => adjustPosition(0, -10)} style={DpadStyle}><ChevronUp size={20} /></button>
                                <div />
                                <button onClick={() => adjustPosition(-10, 0)} style={DpadStyle}><ChevronLeft size={20} /></button>
                                <button onClick={resetImage} style={{ ...DpadStyle, background: '#ef4444' }}><RefreshCw size={18} /></button>
                                <button onClick={() => adjustPosition(10, 0)} style={DpadStyle}><ChevronRight size={20} /></button>
                                <div />
                                <button onClick={() => adjustPosition(0, 10)} style={DpadStyle}><ChevronDown size={20} /></button>
                                <div />
                            </div>
                        </div>

                        <div style={{ textAlign: 'center' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: '#94a3b8', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                                Zoom
                            </label>
                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                <button onClick={() => adjustScale(-0.1)} style={ZoomButtonStyle}>
                                    <ZoomOut size={18} /> Out
                                </button>
                                <button onClick={() => adjustScale(0.1)} style={ZoomButtonStyle}>
                                    <ZoomIn size={18} /> In
                                </button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </div>
    );
};

export default IDCreator;
