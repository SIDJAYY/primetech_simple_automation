import React from 'react';
import { Send, ArrowLeft, CheckCircle2, Phone, Mail, Globe, MapPin, Building2, Apple as FilePdf, Smartphone, User } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const QRGenerator = ({
    formData,
    setFormData,
    handleSubmit,
    step,
    setStep,
    qrValue,
    generateCardDataURL,
    downloadPDF,
    downloadQR,
    downloadBack
}) => {
    const STANDARD_AREAS = [
        "NCR",
        "CENTRAL LUZON",
        "SOUTHERN LUZON",
        "NORTHERN LUZON",
        "VISAYAS",
        "NESMIN",
        "WESMIN",
        "METRO MANILA"
    ];

    const [previewUrl, setPreviewUrl] = React.useState(null);

    const handleChange = (e) => {
        const { name, value } = e.target;

        // Custom validation for Area "OTHERS" selection
        if (name === 'area_select') {
            if (value === 'OTHERS') {
                // Clear the area so the input shows empty or placeholder
                setFormData({ ...formData, area: '' });
            } else {
                setFormData({ ...formData, area: value });
            }
            return;
        }

        // Phone number validation: Allow only digits and '+'
        if (name === 'phone' || name === 'phone2') {
            if (/^[0-9+]*$/.test(value)) {
                setFormData({ ...formData, [name]: value });
            }
            return;
        }

        setFormData({ ...formData, [name]: value });
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData({ ...formData, profileImage: reader.result });
            };
            reader.readAsDataURL(file);
        }
    };

    React.useEffect(() => {
        const updatePreview = async () => {
            // Need a tiny timeout to let the hidden QRCodeCanvas render if qrValue just changed
            await new Promise(r => setTimeout(r, 50));
            const url = await generateCardDataURL();
            if (url) setPreviewUrl(url);
        };
        updatePreview();
    }, [formData, qrValue, generateCardDataURL]);

    return (
        <div className="animate-fade-in dash-form-container">
            {/* Hidden QR Generator for PDF/PNG export */}
            <div style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}>
                <QRCodeCanvas
                    id="qr-code-canvas"
                    value={qrValue || 'placeholder'}
                    size={512}
                    level="H"
                />
            </div>

            {step === 'generating' ? (
                <div style={{ textAlign: 'center', padding: '5rem' }}>
                    <div className="loader" />
                    <h2 style={{ color: 'var(--primary)' }}>Crafting Your Card...</h2>
                </div>
            ) : step === 'success' ? (
                <div className="animate-fade-in">
                    <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
                        <div style={{ color: '#10b981', marginBottom: '1rem' }}>
                            <CheckCircle2 size={48} style={{ margin: '0 auto' }} />
                        </div>
                        <h1 style={{ fontSize: '1.875rem', fontWeight: '800', color: 'var(--primary)' }}>Card Generated!</h1>
                        <p style={{ color: '#64748b' }}>Your official Pertua digital business card is ready.</p>
                    </header>

                    <div className="business-card-preview-simple">
                        <div className="preview-container">
                            <h3>Front Card</h3>
                            <img src={previewUrl} alt="Card Front" className="actual-preview-img" />
                        </div>
                        <div className="preview-container">
                            <h3>Back Card</h3>
                            <img src="/back_card.svg" alt="Card Back" className="actual-preview-img" />
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', marginTop: '2.5rem' }}>
                        <button onClick={downloadPDF} className="btn btn-primary" style={{ width: 'auto', padding: '1rem 2rem', background: '#ce2228' }}>
                            DOWNLOAD PDF
                        </button>
                        <button onClick={() => downloadQR('png')} className="btn btn-secondary" style={{ width: 'auto', padding: '1rem 2rem' }}>
                            FRONT (PNG)
                        </button>
                        <button onClick={downloadBack} className="btn btn-secondary" style={{ width: 'auto', padding: '1rem 2rem' }}>
                            BACK (PNG)
                        </button>
                        <button onClick={() => setStep('form')} className="btn btn-secondary" style={{ width: 'auto', padding: '1rem 2rem', background: '#f8fafc' }}>
                            <ArrowLeft size={18} /> CREATE ANOTHER
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <header style={{ marginBottom: '2.5rem' }}>
                        <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.5rem', letterSpacing: '-0.025em' }}>
                            Design New Card
                        </h1>
                        <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>Enter the personnel details to generate an official digital Calling Card.</p>
                    </header>

                    <div className="generator-columns">
                        <div className="glass-card" style={{ padding: '2rem', background: 'white', borderRadius: '1.25rem' }}>
                            <form onSubmit={handleSubmit}>
                                <div className="form-grid">
                                    <div className="form-group full-width">
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            <Smartphone size={16} /> PROFILE PICTURE
                                        </label>
                                        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1rem' }}>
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
                                                {formData.profileImage ? (
                                                    <img src={formData.profileImage} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : <User size={40} color="#cbd5e1" />}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    id="pfp-upload"
                                                    onChange={handleImageChange}
                                                    style={{ display: 'none' }}
                                                />
                                                <label htmlFor="pfp-upload" className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8rem', cursor: 'pointer', display: 'inline-flex' }}>
                                                    CHOOSE PHOTO
                                                </label>
                                                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.5rem' }}>PNG or JPG. Square works best.</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="form-group full-width" style={{ padding: '1rem', background: '#f8fafc', borderRadius: '0.5rem', border: '1px dashed #cbd5e1' }}>
                                        <label>Recover Old QR (Optional)</label>
                                        <p style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.5rem' }}>Paste the full URL from an old printed QR code to link it to this new profile.</p>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="https://your-domain.com/?mode=scan&id=OLD_UUID..."
                                            value={formData.oldId}
                                            onChange={(e) => {
                                                const val = e.target.value;
                                                // Extract ID from URL if pasted, else just use the value
                                                let extractedId = val;
                                                try {
                                                    const url = new URL(val);
                                                    const idParams = url.searchParams.get('id');
                                                    if (idParams) extractedId = idParams;
                                                } catch (err) {}
                                                setFormData({ ...formData, oldId: extractedId });
                                            }}
                                        />
                                        {formData.oldId && (
                                            <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#10b981', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                <CheckCircle2 size={14} /> ID Detected: {formData.oldId}
                                            </div>
                                        )}
                                    </div>

                                    <div className="form-group">
                                        <label>Full Name</label> <label style={{ color: 'red' }}>*</label>
                                        <input type="text" name="fullname" className="form-input" placeholder="Juan Dela Cruz" required value={formData.fullname} onChange={handleChange} />
                                    </div>
                                    <div className="form-group">
                                        <label>Position</label>
                                        <input type="text" name="position" className="form-input" placeholder="IT Specialist" required value={formData.position} onChange={handleChange} />
                                    </div>
                                    <div className="form-group">
                                        <label>Phone Number</label>
                                        <input
                                            type="tel"
                                            name="phone"
                                            className="form-input"
                                            placeholder="+639 XXX XXX XXX"
                                            required
                                            value={formData.phone}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Secondary Phone (Optional)</label>
                                        <input
                                            type="tel"
                                            name="phone2"
                                            className="form-input"
                                            placeholder="+639 XXX XXX XXX"
                                            value={formData.phone2}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Telephone Number</label>
                                        <input
                                            type="text"
                                            name="telephone"
                                            className="form-input"
                                            placeholder="(02)779-28690 | (044)324-7076"
                                            value={formData.telephone}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Company</label>
                                        <input type="text" name="company" className="form-input" placeholder="Lower Bulacan-Central Luzon" required value={formData.company} onChange={handleChange} />
                                    </div>
                                    <div className="form-group">
                                        <label>Area / Region</label>
                                        <select
                                            name="area_select"
                                            className="form-input"
                                            value={STANDARD_AREAS.includes(formData.area) ? formData.area : 'OTHERS'}
                                            onChange={handleChange}
                                        >
                                            {STANDARD_AREAS.map(area => (
                                                <option key={area} value={area}>{area}</option>
                                            ))}
                                            <option value="OTHERS">OTHERS (Specify)</option>
                                        </select>

                                        {/* Show text input if OTHERS is selected (or if area is not in standard list) */}
                                        {!STANDARD_AREAS.includes(formData.area) && (
                                            <div className="animate-fade-in" style={{ marginTop: '0.5rem' }}>
                                                <input
                                                    type="text"
                                                    name="area"
                                                    className="form-input"
                                                    placeholder="Enter specific area/region"
                                                    required
                                                    value={formData.area}
                                                    onChange={handleChange}
                                                    style={{ borderColor: 'var(--primary)', background: '#f8fafc' }}
                                                />
                                            </div>
                                        )}
                                    </div>
                                    <div className="form-group">
                                        <label>Email Address</label>
                                        <input type="email" name="email" className="form-input" placeholder="username.primetech@gmail.com" required value={formData.email} onChange={handleChange} />
                                    </div>
                                    <div className="form-group full-width">
                                        <label>Office Address</label>
                                        <select name="address" className="form-input" required value={formData.address} onChange={handleChange}>
                                            <option value="35 Santo Niño Street, Barangay San Antonio, Quezon City, 1105. Metro Manila">Primetech Office Roosevelt</option>
                                            <option value="0373 J.P Rizal St., Barangay Santa Barbara , Baliwag Bulacan, 3006 Philippines">Primetech Plant Baliwag</option>
                                        </select>
                                    </div>
                                </div>

                                <div style={{ marginTop: '2.5rem', display: 'flex' }}>
                                    <button type="submit" className="btn btn-primary" style={{ height: '54px', borderRadius: '1rem' }}>
                                        GENERATE PERTUA CALLING CARD
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div style={{ position: 'sticky', top: '2.5rem' }}>
                            <div className="glass-card" style={{ padding: '1.5rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                                    <h3 style={{ fontSize: '0.75rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Card Preview</h3>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <div style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%' }}></div>
                                        <div style={{ width: '8px', height: '8px', background: '#e2e8f0', borderRadius: '50%' }}></div>
                                        <div style={{ width: '8px', height: '8px', background: '#e2e8f0', borderRadius: '50%' }}></div>
                                    </div>
                                </div>

                                {previewUrl ? (
                                    <div style={{ position: 'relative' }}>
                                        <img
                                            src={previewUrl}
                                            alt="Preview"
                                            style={{
                                                width: '100%',
                                                borderRadius: '16px',
                                                boxShadow: '0 20px 40px rgba(0,0,0,0.12)',
                                                border: '1px solid rgba(0,0,0,0.05)'
                                            }}
                                        />
                                        <div style={{ position: 'absolute', bottom: '-10px', left: '20px', right: '20px', height: '10px', background: 'rgba(0,0,0,0.05)', filter: 'blur(10px)', borderRadius: '50%' }}></div>
                                    </div>
                                ) : (
                                    <div className="preview-placeholder" style={{ height: '200px', borderRadius: '16px' }}>
                                        Enter details to see preview
                                    </div>
                                )}

                                <div style={{ marginTop: '2rem', background: '#f8fafc', padding: '1.25rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#475569', fontSize: '0.875rem' }}>
                                        <div style={{ background: '#dcfce7', color: '#16a34a', padding: '0.5rem', borderRadius: '0.5rem' }}>
                                            <CheckCircle2 size={16} />
                                        </div>
                                        <span>Real-time rendering active</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default QRGenerator;
