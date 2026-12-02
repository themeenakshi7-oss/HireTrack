import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import {
    BriefcaseBusiness,
    LayoutDashboard,
    KanbanSquare,
    LogOut,
    Plus,
    Search,
    Bell,
    ArrowUpRight,
    CalendarDays,
    CircleDollarSign,
    Building2,
    Menu,
    X,
    UserRound,
    Camera,
    Save,
    LockKeyhole
} from 'lucide-react';

import {
    api,
    getToken,
    saveSession,
    clearSession,
    getProfile,
    updateProfile,
    changePassword
} from './api';
const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];
const emptyForm = { company: '', title: '', status: 'Applied', location: '', salary: '', job_url: '', description: '', notes: '', applied_date: new Date().toISOString().slice(0, 10), reminder_date: '' };
function Auth({ mode }) {
    const [form, setForm] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const nav = useNavigate();
    async function submit(e) { e.preventDefault(); setError(''); setBusy(true); try { const data = await api(`/auth/${mode}`, { method: 'POST', body: JSON.stringify(form) }); saveSession(data); nav('/'); } catch (e) { setError(e.message) } finally { setBusy(false) } }
    return <div className="auth-page"><div className="auth-visual"><div className="brand brand-light"><span className="brand-icon"><BriefcaseBusiness size={21} /></span> HireTrack</div><div className="auth-message"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h1>Make your next move<br /><em>your best one.</em></h1><p>One calm, clear place to organize your job search, prepare for interviews, and keep every opportunity moving.</p><div className="mini-board"><div><b>Application pipeline</b><span className="live-dot">● Active</span></div><div className="mini-bars"><i /><i /><i /><i /><i /></div><small>Progress you can actually see.</small></div></div><div className="auth-foot">A little more clarity. A lot less chaos.</div></div><div className="auth-form-wrap"><form className="auth-form" onSubmit={submit}><span className="eyebrow">CAREER WORKSPACE</span><h2>{mode === 'register' ? 'Create your account' : 'Welcome back'}</h2><p className="muted">{mode === 'register' ? 'Build a more organized job search.' : 'Pick up right where you left off.'}</p>{mode === 'register' && <label>Full name<input required autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Alex Morgan" /></label>}<label>Email address<input type="email" required autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label><label>Password<input type="password" required minLength={8} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" /></label>{error && <div className="error">{error}</div>}<button className="btn btn-primary btn-wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</button><p className="switch-auth">{mode === 'register' ? 'Already have an account?' : 'New to HireTrack?'} <Link to={mode === 'register' ? '/login' : '/register'}>{mode === 'register' ? 'Sign in' : 'Create an account'}</Link></p><div className="secure-note">🔒 Your job search data is private to your account.</div></form></div></div>
}
function Shell({ children, user, onLogout }) {
    const [mobile, setMobile] = useState(false); const loc = useLocation(); const navItems = [
        { to: '/', label: 'Overview', icon: LayoutDashboard },
        { to: '/applications', label: 'Applications', icon: KanbanSquare },
        { to: '/profile', label: 'My Profile', icon: UserRound }
    ]; return <div className="app-shell"><aside className={`sidebar ${mobile ? 'sidebar-open' : ''}`}><Link to="/" className="brand"><span className="brand-icon"><BriefcaseBusiness size={21} /></span> HireTrack</Link><div className="workspace-label">WORKSPACE</div><nav>{navItems.map(n => <Link key={n.to} onClick={() => setMobile(false)} className={`nav-link ${(loc.pathname === n.to || (n.to !== '/' && loc.pathname.startsWith(n.to))) ? 'active' : ''}`} to={n.to}><n.icon size={18} />{n.label}{n.to === '/applications' && <span className="nav-arrow">↗</span>}</Link>)}</nav><div className="sidebar-bottom"><div className="help-card"><div className="help-icon">✦</div><b>Small steps add up.</b><p>Your next opportunity could be one application away.</p></div><div className="profile">
        <Link to="/profile" className="avatar" title="My Profile">
            {user?.avatar_data ? (
                <img src={user.avatar_data} alt="Profile" />
            ) : (
                (user?.name || 'U').slice(0, 1).toUpperCase()
            )}
        </Link>
        <div className="profile-info"><b>{user?.name || 'Your account'}</b><span>{user?.email || ''}</span></div><button className="icon-btn logout" title="Sign out" onClick={onLogout}><LogOut size={17} /></button></div></div></aside>{mobile && <div className="mobile-scrim" onClick={() => setMobile(false)} />}<main className="main-area"><header className="topbar"><button className="icon-btn mobile-menu" onClick={() => setMobile(!mobile)}>{mobile ? <X /> : <Menu />}</button><div className="crumb">My workspace <span>/</span> <b>{loc.pathname === '/applications'
            ? 'Applications'
            : loc.pathname === '/profile'
                ? 'My Profile'
                : 'Overview'}</b></div><div className="topbar-right"><span className="today-pill"><span /> Your career, in progress</span><Link to="/profile" className="top-avatar" title="My Profile">
                    {user?.avatar_data ? (
                        <img src={user.avatar_data} alt="Profile" />
                    ) : (
                        (user?.name || 'U').slice(0, 1).toUpperCase()
                    )}
                </Link></div></header><div className="page-content">{children}</div><footer>Made for your next chapter <span>·</span> HireTrack</footer></main></div>
}

function Profile({ user, onUserUpdate }) {
    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        location: '',
        professional_title: '',
        bio: '',
        avatar_data: ''
    });

    const [passwords, setPasswords] = useState({
        current_password: '',
        new_password: '',
        confirm_password: ''
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [passwordMessage, setPasswordMessage] = useState('');
    const [passwordError, setPasswordError] = useState('');

    useEffect(() => {
        async function loadProfile() {
            try {
                const data = await getProfile();
                setForm({
                    name: data.name || '',
                    email: data.email || '',
                    phone: data.phone || '',
                    location: data.location || '',
                    professional_title: data.professional_title || '',
                    bio: data.bio || '',
                    avatar_data: data.avatar_data || ''
                });
            } catch (e) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        }

        loadProfile();
    }, []);

    function handleImage(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowed = ['image/jpeg', 'image/png', 'image/webp'];

        if (!allowed.includes(file.type)) {
            setError('Choose a JPG, PNG or WebP image.');
            e.target.value = '';
            return;
        }

        if (file.size > 450 * 1024) {
            setError('Please choose an image smaller than 450 KB.');
            e.target.value = '';
            return;
        }

        const reader = new FileReader();

        reader.onload = () => {
            setForm(prev => ({
                ...prev,
                avatar_data: reader.result
            }));
            setError('');
        };

        reader.onerror = () => {
            setError('Could not read the selected image.');
        };

        reader.readAsDataURL(file);
    }

    async function save(e) {
        e.preventDefault();
        setSaving(true);
        setError('');
        setMessage('');

        try {
            const result = await updateProfile(form);

            const updatedUser = {
                ...user,
                ...result.user
            };

            localStorage.setItem(
                'hiretrack_user',
                JSON.stringify(updatedUser)
            );

            onUserUpdate(updatedUser);
            setForm(prev => ({ ...prev, ...result.user }));
            setMessage('Your profile was updated successfully.');
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    async function savePassword(e) {
        e.preventDefault();
        setPasswordError('');
        setPasswordMessage('');

        if (passwords.new_password !== passwords.confirm_password) {
            setPasswordError('New passwords do not match.');
            return;
        }

        if (passwords.new_password.length < 8) {
            setPasswordError('Password must contain at least 8 characters.');
            return;
        }

        try {
            await changePassword({
                current_password: passwords.current_password,
                new_password: passwords.new_password
            });

            setPasswords({
                current_password: '',
                new_password: '',
                confirm_password: ''
            });

            setPasswordMessage('Password changed successfully.');
        } catch (e) {
            setPasswordError(e.message);
        }
    }

    if (loading) {
        return <div className="loading">Loading your profile...</div>;
    }

    return (
        <>
            <PageHeading
                eyebrow="YOUR ACCOUNT"
                title="My Profile"
                subtitle="Manage your personal information and account settings."
            />

            <div className="profile-page">

                <section className="panel profile-hero">
                    <div className="profile-photo-area">
                        <div className="profile-large-avatar">
                            {form.avatar_data ? (
                                <img src={form.avatar_data} alt="Profile" />
                            ) : (
                                <span>
                                    {(form.name || 'U').charAt(0).toUpperCase()}
                                </span>
                            )}
                        </div>

                        <label className="btn btn-secondary photo-upload">
                            <Camera size={16} />
                            Upload photo
                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleImage}
                                hidden
                            />
                        </label>

                        {form.avatar_data && (
                            <button
                                type="button"
                                className="text-link danger-link"
                                onClick={() =>
                                    setForm(prev => ({ ...prev, avatar_data: '' }))
                                }
                            >
                                Remove photo
                            </button>
                        )}
                    </div>

                    <div className="profile-hero-info">
                        <span className="eyebrow">YOUR HIRETRACK ACCOUNT</span>
                        <h2>{form.name || 'Your name'}</h2>
                        <p>{form.professional_title || 'Add your professional title'}</p>
                        <span className="profile-email">{form.email}</span>
                    </div>
                </section>

                <form className="panel profile-form" onSubmit={save}>
                    <div className="panel-heading">
                        <div>
                            <h3>Personal information</h3>
                            <p>Update the details associated with your account.</p>
                        </div>
                        <UserRound size={21} />
                    </div>

                    <div className="form-grid">
                        <label>
                            Full name *
                            <input
                                required
                                maxLength={100}
                                value={form.name}
                                onChange={e =>
                                    setForm({ ...form, name: e.target.value })
                                }
                                placeholder="Your full name"
                            />
                        </label>

                        <label>
                            Email address
                            <input
                                type="email"
                                value={form.email}
                                disabled
                            />
                            <small>Email cannot be changed here.</small>
                        </label>

                        <label>
                            Phone number
                            <input
                                type="tel"
                                maxLength={30}
                                value={form.phone}
                                onChange={e =>
                                    setForm({ ...form, phone: e.target.value })
                                }
                                placeholder="Your phone number"
                            />
                        </label>

                        <label>
                            Location
                            <input
                                maxLength={100}
                                value={form.location}
                                onChange={e =>
                                    setForm({ ...form, location: e.target.value })
                                }
                                placeholder="e.g. Delhi, India"
                            />
                        </label>

                        <label className="full-field">
                            Professional title
                            <input
                                maxLength={100}
                                value={form.professional_title}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        professional_title: e.target.value
                                    })
                                }
                                placeholder="e.g. Frontend Developer"
                            />
                        </label>

                        <label className="full-field">
                            About me
                            <textarea
                                rows="4"
                                maxLength={1000}
                                value={form.bio}
                                onChange={e =>
                                    setForm({ ...form, bio: e.target.value })
                                }
                                placeholder="Tell us a little about yourself..."
                            />
                        </label>
                    </div>

                    {error && <div className="error">{error}</div>}
                    {message && <div className="profile-success">{message}</div>}

                    <div className="modal-actions">
                        <button
                            className="btn btn-primary"
                            disabled={saving}
                        >
                            <Save size={16} />
                            {saving ? 'Saving...' : 'Save profile'}
                        </button>
                    </div>
                </form>
{/* 
                <form className="panel profile-form" onSubmit={savePassword}>
                    <div className="panel-heading">
                        <div>
                            <h3>Change password</h3>
                            <p>Keep your HireTrack account secure.</p>
                        </div>
                        <LockKeyhole size={21} />
                    </div>

                    <div className="form-grid">
                        <label className="full-field">
                            Current password
                            <input
                                type="password"
                                required
                                autoComplete="current-password"
                                value={passwords.current_password}
                                onChange={e =>
                                    setPasswords({
                                        ...passwords,
                                        current_password: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            New password
                            <input
                                type="password"
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={passwords.new_password}
                                onChange={e =>
                                    setPasswords({
                                        ...passwords,
                                        new_password: e.target.value
                                    })
                                }
                            />
                        </label>

                        <label>
                            Confirm new password
                            <input
                                type="password"
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={passwords.confirm_password}
                                onChange={e =>
                                    setPasswords({
                                        ...passwords,
                                        confirm_password: e.target.value
                                    })
                                }
                            />
                        </label>
                    </div>

                    {passwordError && (
                        <div className="error">{passwordError}</div>
                    )}

                    {passwordMessage && (
                        <div className="profile-success">{passwordMessage}</div>
                    )}

                    <div className="modal-actions">
                        <button className="btn btn-primary">
                            <LockKeyhole size={16} />
                            Update password
                        </button>
                    </div>
                </form> */}

            </div>
        </>
    );
}
function PageHeading({ eyebrow, title, subtitle, action }) { return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>{action}</div> }
function Dashboard() { const [data, setData] = useState(null); const [error, setError] = useState(''); useEffect(() => { api('/dashboard').then(setData).catch(e => setError(e.message)) }, []); if (error) return <div className="error">{error}</div>; const counts = data?.counts || {}; return <><PageHeading eyebrow="MONDAY, MADE MANAGEABLE" title="Good things are in motion." subtitle="A clear view of your search, all in one place." action={<Link className="btn btn-primary" to="/applications?new=1"><Plus size={17} /> Add application</Link>} /><div className="welcome-banner"><div><span className="banner-tag">YOUR CAREER DASHBOARD</span><h2>Every application is a step forward.</h2><p>Keep the momentum going. Your next opportunity is worth the effort.</p><Link to="/applications" className="banner-link">View your pipeline <ArrowUpRight size={16} /></Link></div><div className="banner-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="art-card"><span>APPLICATION TRACKER</span><div className="art-progress"><i /><i /><i /><i /></div><b>{data?.total ?? '—'} <small>opportunities</small></b><div className="art-spark">↗</div></div><div className="art-star">✳</div></div></div><div className="section-title"><div><h2>Your search at a glance</h2><p>Little wins worth keeping track of.</p></div><span className="updated-label"><span /> Live overview</span></div><div className="stats-grid"><Stat icon={BriefcaseBusiness} label="Total applications" value={data?.total ?? '—'} tone="blue" note="Your opportunities" /><Stat icon={CalendarDays} label="Interviews" value={counts.Interview || 0} tone="purple" note="In progress" /><Stat icon={CircleDollarSign} label="Offers received" value={counts.Offer || 0} tone="green" note="A reason to celebrate" /><Stat icon={Building2} label="Awaiting response" value={counts.Applied || 0} tone="orange" note="Keep the momentum" /></div><div className="dashboard-grid"><section className="panel pipeline-panel"><div className="panel-heading"><div><h3>Application pipeline</h3><p>Where each opportunity stands.</p></div><Link to="/applications" className="text-link">Open board <ArrowUpRight size={15} /></Link></div><div className="pipeline-list">{STATUSES.map((s, i) => <div className="pipeline-row" key={s}><div className="pipeline-label"><span className={`status-dot dot-${i}`} />{s}</div><div className="pipeline-track"><span style={{ width: `${data?.total ? Math.max(4, (counts[s] || 0) / data.total * 100) : 0}%` }} className={`pipeline-fill fill-${i}`} /></div><b>{counts[s] || 0}</b></div>)}</div><Link to="/applications" className="panel-bottom-link">Manage applications <ArrowUpRight size={15} /></Link></section><section className="panel reminders-panel"><div className="panel-heading"><div><h3>Coming up next</h3><p>Reminders you have set.</p></div><span className="round-icon"><Bell size={17} /></span></div>{!data?.upcoming?.length ? <div className="empty-reminders"><div className="empty-illustration"><CalendarDays size={24} /></div><b>A little breathing room.</b><p>No upcoming reminders yet. Add a follow-up date to keep an opportunity on your radar.</p><Link to="/applications" className="text-link">Set a reminder <ArrowUpRight size={15} /></Link></div> : <div className="reminder-list">{data.upcoming.map(a => <div className="reminder-item" key={a.id}><div className="reminder-date">{a.reminder_date.slice(5).replace('-', '/')}</div><div><b>{a.company}</b><span>{a.title}</span></div><span className="reminder-status">{a.status}</span></div>)}</div>}</section></div></> }
function Stat({ icon: Icon, label, value, tone, note }) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><span className="stat-label">{label}</span><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div> }
function Applications() {
    const [apps, setApps] = useState([]); const [query, setQuery] = useState(''); const [status, setStatus] = useState('All statuses'); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [modal, setModal] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(emptyForm); const [view, setView] = useState('board'); const [saving, setSaving] = useState(false); const [interviewFor, setInterviewFor] = useState(null); const [interviews, setInterviews] = useState([]); const [interviewForm, setInterviewForm] = useState({ interview_date: '', interview_type: 'Technical', notes: '' }); const location = useLocation();
    async function load() { setLoading(true); try { const p = new URLSearchParams(); if (query) p.set('q', query); if (status !== 'All statuses') p.set('status', status); setApps(await api(`/applications?${p}`)); setError('') } catch (e) { setError(e.message) } finally { setLoading(false) } } useEffect(() => { load() }, [query, status]); useEffect(() => { if (new URLSearchParams(location.search).get('new')) openNew() }, []);
    function openNew() { setEditing(null); setForm(emptyForm); setModal(true) } function openEdit(a) { setEditing(a); setForm({ ...emptyForm, ...a }); setModal(true) }
    async function save(e) { e.preventDefault(); setSaving(true); setError(''); try { if (editing) await api(`/applications/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) }); else await api('/applications', { method: 'POST', body: JSON.stringify(form) }); setModal(false); await load() } catch (e) { setError(e.message) } finally { setSaving(false) } }
    async function changeStatus(a, newStatus) { try { await api(`/applications/${a.id}`, { method: 'PUT', body: JSON.stringify({ ...a, status: newStatus }) }); await load() } catch (e) { setError(e.message) } }
    async function remove(a) { if (!window.confirm(`Delete the ${a.company} application? This cannot be undone.`)) return; try { await api(`/applications/${a.id}`, { method: 'DELETE' }); await load() } catch (e) { setError(e.message) } }
    function exportCSV() { const cols = ['company', 'title', 'status', 'location', 'salary', 'job_url', 'applied_date', 'reminder_date', 'description', 'notes']; const esc = v => `"${String(v ?? '').replaceAll('"', '""')}"`; const csv = [cols.join(','), ...apps.map(a => cols.map(k => esc(a[k])).join(','))].join('\r\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); const link = document.createElement('a'); link.href = url; link.download = 'hiretrack-applications.csv'; link.click(); URL.revokeObjectURL(url) }
    async function showInterviews(a) { setInterviewFor(a); try { setInterviews(await api(`/applications/${a.id}/interviews`)) } catch (e) { setError(e.message) } } async function addInterview(e) { e.preventDefault(); try { await api(`/applications/${interviewFor.id}/interviews`, { method: 'POST', body: JSON.stringify(interviewForm) }); setInterviews(await api(`/applications/${interviewFor.id}/interviews`)); setInterviewForm({ interview_date: '', interview_type: 'Technical', notes: '' }) } catch (e) { setError(e.message) } }
    return <><PageHeading eyebrow="YOUR OPPORTUNITIES" title="Applications" subtitle="Keep every opportunity moving, one step at a time." action={<button className="btn btn-primary" onClick={openNew}><Plus size={17} /> Add application</button>} /><div className="app-toolbar"><div className="search-box"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search companies, roles…" /></div><select className="filter-select" value={status} onChange={e => setStatus(e.target.value)}><option>All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select><div className="view-switch"><button className={view === 'board' ? 'selected' : ''} onClick={() => setView('board')}><KanbanSquare size={16} /> Board</button><button className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')}>List</button></div><button className="btn btn-secondary export-btn" onClick={exportCSV}>Export CSV ↗</button></div>{error && <div className="error inline-error">{error}<button onClick={() => setError('')}>×</button></div>}{loading ? <div className="loading">Loading your applications…</div> : apps.length === 0 ? <div className="empty-state"><div className="empty-illustration"><BriefcaseBusiness size={27} /></div><h3>No applications found</h3><p>{query || status !== 'All statuses' ? 'Try changing your search or filter.' : 'Your next chapter starts with one application. Add your first opportunity here.'}</p><button className="btn btn-primary" onClick={openNew}><Plus size={17} /> Add application</button></div> : view === 'board' ? <div className="kanban-board">{STATUSES.map((s, i) => { const group = apps.filter(a => a.status === s); return <section className="kanban-column" key={s}><div className="column-heading"><span className={`status-dot dot-${i}`} /><b>{s}</b><span className="column-count">{group.length}</span><span className="column-menu">···</span></div><div className="column-cards">{group.map(a => <ApplicationCard key={a.id} app={a} onEdit={openEdit} onDelete={remove} onInterviews={showInterviews} onStatus={changeStatus} />)}{group.length === 0 && <div className="column-empty">No applications here yet</div>}</div><button className="add-to-column" onClick={() => { setForm({ ...emptyForm, status: s }); setEditing(null); setModal(true) }}><Plus size={15} /> Add opportunity</button></section> })}</div> : <div className="table-wrap"><table><thead><tr><th>COMPANY / ROLE</th><th>STATUS</th><th>LOCATION</th><th>SALARY</th><th>FOLLOW-UP</th><th>ACTIONS</th></tr></thead><tbody>{apps.map(a => <tr key={a.id}><td><b>{a.company}</b><span>{a.title}</span></td><td><select className="status-select" value={a.status} onChange={e => changeStatus(a, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></td><td>{a.location || '—'}</td><td>{a.salary || '—'}</td><td>{a.reminder_date || '—'}</td><td><button className="text-link" onClick={() => openEdit(a)}>Edit</button> · <button className="text-link" onClick={() => showInterviews(a)}>Interviews</button> · <button className="text-link danger-link" onClick={() => remove(a)}>Delete</button></td></tr>)}</tbody></table></div>}<div className="results-foot">Showing <b>{apps.length}</b> {apps.length === 1 ? 'opportunity' : 'opportunities'} <span>·</span> Your career, in progress</div>
        {modal && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false) }}><form className="modal" onSubmit={save}><div className="modal-heading"><div><span className="eyebrow">OPPORTUNITY DETAILS</span><h2>{editing ? 'Edit application' : 'Add an application'}</h2></div><button type="button" className="icon-btn" onClick={() => setModal(false)}><X size={20} /></button></div><div className="form-grid"><label>Company *<input required value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} placeholder="e.g. Acme Inc." /></label><label>Job title *<input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Frontend Developer" /></label><label>Status<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label><label>Location<input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Remote / City" /></label><label>Salary / range<input value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} placeholder="e.g. ₹8–12 LPA" /></label><label>Applied date<input type="date" value={form.applied_date} onChange={e => setForm({ ...form, applied_date: e.target.value })} /></label><label>Follow-up reminder<input type="date" value={form.reminder_date} onChange={e => setForm({ ...form, reminder_date: e.target.value })} /></label><label>Job posting URL<input type="url" value={form.job_url} onChange={e => setForm({ ...form, job_url: e.target.value })} placeholder="https://…" /></label><label className="full-field">Job description<textarea rows="3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Responsibilities, requirements, and anything to remember…" /></label><label className="full-field">Notes<textarea rows="3" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Recruiter name, follow-up details, preparation notes…" /></label></div>{error && <div className="error">{error}</div>}<div className="modal-actions"><button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save application'}</button></div></form></div>}
        {interviewFor && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setInterviewFor(null) }}><div className="modal interview-modal"><div className="modal-heading"><div><span className="eyebrow">INTERVIEW RECORDS</span><h2>{interviewFor.company}</h2><p className="muted">{interviewFor.title}</p></div><button className="icon-btn" onClick={() => setInterviewFor(null)}><X size={20} /></button></div><div className="interview-list">{interviews.length ? interviews.map(i => <div className="interview-record" key={i.id}><CalendarDays size={18} /><div><b>{new Date(i.interview_date).toLocaleString()}</b><span>{i.interview_type} {i.notes ? `· ${i.notes}` : ''}</span></div></div>) : <p className="muted">No interviews recorded for this application yet.</p>}</div><form className="interview-form" onSubmit={addInterview}><h3>Add interview</h3><label>Date and time<input type="datetime-local" required value={interviewForm.interview_date} onChange={e => setInterviewForm({ ...interviewForm, interview_date: e.target.value })} /></label><label>Interview type<select value={interviewForm.interview_type} onChange={e => setInterviewForm({ ...interviewForm, interview_type: e.target.value })}>{['HR', 'Technical', 'Managerial', 'Portfolio', 'Other'].map(s => <option key={s}>{s}</option>)}</select></label><label>Notes<textarea rows="2" value={interviewForm.notes} onChange={e => setInterviewForm({ ...interviewForm, notes: e.target.value })} placeholder="Topics, interviewer, prep notes…" /></label><button className="btn btn-primary btn-wide">Save interview</button></form></div></div>}
    </>
}
function ApplicationCard({ app, onEdit, onDelete, onInterviews, onStatus }) { return <article className="application-card"><div className="card-top"><div className="company-mark">{app.company.slice(0, 1).toUpperCase()}</div><button className="card-more" title="Delete application" onClick={() => onDelete(app)}>···</button></div><h3>{app.title}</h3><div className="card-company">{app.company}</div>{app.location && <div className="card-meta"><span>⌖</span>{app.location}</div>}{app.salary && <div className="card-meta"><span>↗</span>{app.salary}</div>}{app.description && <p className="card-description">{app.description}</p>}{app.reminder_date && <div className="card-reminder"><CalendarDays size={13} /> Follow up {app.reminder_date}</div>}<div className="card-footer"><button onClick={() => onEdit(app)}>Edit details</button><button onClick={() => onInterviews(app)}>Interviews</button><select aria-label={`Change status for ${app.company}`} value={app.status} onChange={e => onStatus(app, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div></article> }
export default function App() {
    const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('hiretrack_user')) } catch { return null } }); const nav = useNavigate(); function logout() { clearSession(); setUser(null); nav('/login') } useEffect(() => { if (!getToken() && user) setUser(null) }, []); return <Routes><Route path="/login" element={getToken() ? <Navigate to="/" /> : <Auth mode="login" />} /><Route path="/register" element={getToken() ? <Navigate to="/" /> : <Auth mode="register" />} /><Route path="/" element={getToken() ? <Shell user={user} onLogout={logout}><Dashboard /></Shell> : <Navigate to="/login" />} /><Route path="/applications" element={getToken() ? <Shell user={user} onLogout={logout}><Applications /></Shell> : <Navigate to="/login" />} /><Route
        path="/profile"
        element={
            getToken()
                ? (
                    <Shell user={user} onLogout={logout}>
                        <Profile
                            user={user}
                            onUserUpdate={setUser}
                        />
                    </Shell>
                )
                : <Navigate to="/login" />
        }
    /><Route path="*" element={<Navigate to="/" />} /></Routes>
}
