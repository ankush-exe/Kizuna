import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const formatDate = (value) => value
  ? new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`))
  : 'Not specified';

const initials = (name = 'Kizuna') => name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

function Logo() {
  return <a className="brand" href="#top" aria-label="Kizuna home"><span className="brand-mark">k</span><span>kizuna<span className="brand-dot">.</span></span></a>;
}

function AuthModal({ mode, onClose, onModeChange, onSubmit, busy }) {
  const [error, setError] = useState('');
  const [values, setValues] = useState({ name: '', email: '', password: '' });

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="icon-button modal-close" onClick={onClose} aria-label="Close">×</button>
        <div className="auth-art"><span className="auth-art-orbit orbit-one" /><span className="auth-art-orbit orbit-two" /><span className="auth-art-spark">✳</span><p>Make your<br />next move.</p><span className="auth-art-caption">A little closer to where you want to be.</span></div>
        <div className="auth-content">
          <span className="eyebrow">{mode === 'login' ? 'WELCOME BACK' : 'YOUR NEXT CHAPTER'}</span>
          <h2 id="auth-title">{mode === 'login' ? 'Sign in to Kizuna' : 'Create your account'}</h2>
          <p className="muted">{mode === 'login' ? 'Pick up where your career journey left off.' : 'Join a community making meaningful career connections.'}</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="form-stack">
            {mode === 'register' && <label>Your name<input autoComplete="name" required minLength="2" maxLength="100" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="Jordan Lee" /></label>}
            <label>Email address<input type="email" autoComplete="email" required value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@example.com" /></label>
            <label>Password<input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 8} maxLength="72" required value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'} /></label>
            <button className="button button-primary button-wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<span aria-hidden="true">↗</span></button>
          </form>
          <p className="auth-switch">{mode === 'login' ? 'New to Kizuna?' : 'Already have an account?'} <button className="text-button" onClick={() => onModeChange(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></p>
        </div>
      </section>
    </div>
  );
}

function InternshipCard({ internship, application, onApply, onViewApplications, onEdit, onDelete, isAdmin, isStudent }) {
  const type = internship.internshipType || 'hybrid';
  const isHired = application?.status === 'hired';
  return (
    <article className="internship-card">
      <div className="card-topline"><div className="company-mark">{initials(internship.company)}</div><span className={`status-pill ${internship.status === 'inactive' ? 'status-muted' : ''}`}>{internship.status || 'active'}</span></div>
      <div className="company-name">{internship.company}</div>
      <h3>{internship.title}</h3>
      <p className="card-description">{internship.description}</p>
      <div className="tag-row"><span className="tag"><span>⌖</span>{internship.location}</span><span className="tag"><span>◷</span>{type}</span><span className="tag"><span>◌</span>{internship.duration}</span></div>
      {internship.requirements?.length > 0 && <div className="skill-row">{internship.requirements.slice(0, 3).map((item) => <span className="skill" key={item}>{item}</span>)}</div>}
      <div className="card-footer"><div><span className="stipend">{internship.stipend || 'Compensation varies'}</span><span className="deadline">Apply by {formatDate(internship.applicationDeadline)}</span></div>
        {isAdmin
          ? <div className="card-actions"><button className="button button-quiet button-small" onClick={() => onEdit(internship)}>Edit</button><button className="icon-button danger-icon" onClick={() => onDelete(internship)} aria-label={`Delete ${internship.title}`}>⌫</button></div>
          : isStudent && application
            ? <button className={`button button-small ${isHired ? 'button-hired' : 'button-outline'}`} onClick={onViewApplications}>{isHired ? 'Working here ✓' : `Applied · ${application.status}`}</button>
            : <button className="button button-outline button-small" onClick={onApply}>{isStudent ? 'Apply now' : 'Sign in to apply'}<span aria-hidden="true">↗</span></button>}
      </div>
    </article>
  );
}

function ApplicationCard({ application, isAdmin, onStatusChange }) {
  const isHired = application.status === 'hired';
  const statusLabel = isHired && !isAdmin ? 'Hired · Working here' : application.status;
  return (
    <article className={`application-card ${isHired ? 'application-card-hired' : ''}`}>
      <div className="application-symbol">{isHired ? '✓' : '↗'}</div>
      <div className="application-main">
        <div className="application-heading"><div><p className="company-name">{application.internship.company}</p><h3>{application.internship.title}</h3></div><span className={`application-status status-${application.status}`}>{statusLabel}</span></div>
        <p className="application-meta">{isAdmin && <><span>{application.student.name}</span><span className="meta-divider">·</span></>}Applied {formatDate(application.createdAt)}</p>
        {!isAdmin && isHired && <p className="hired-note">You were hired and are currently working at {application.internship.company}.</p>}
        <details className="cover-details"><summary>View cover letter</summary><p>{application.coverLetter}</p>{application.resumeUrl && <a href={application.resumeUrl} target="_blank" rel="noreferrer">Open resume ↗</a>}</details>
      </div>
      {isAdmin && <label className="status-select-label">Update status<select value={application.status} onChange={(event) => onStatusChange(application.id, event.target.value)}><option value="pending">Pending</option><option value="reviewing">Reviewing</option><option value="shortlisted">Shortlisted</option><option value="hired">Hired</option><option value="rejected">Rejected</option></select></label>}
    </article>
  );
}

function InternshipForm({ internship, onClose, onSave, busy }) {
  const [error, setError] = useState('');
  const [form, setForm] = useState(() => ({
    title: internship?.title || '', company: internship?.company || '', description: internship?.description || '',
    location: internship?.location || '', internshipType: internship?.internshipType || 'remote',
    duration: internship?.duration || '', stipend: internship?.stipend || '',
    requirements: (internship?.requirements || []).join(', '),
    applicationDeadline: internship?.applicationDeadline?.slice(0, 10) || '',
    status: internship?.status || 'active',
  }));
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event) {
    event.preventDefault(); setError('');
    try {
      await onSave({ ...form, stipend: String(form.stipend), requirements: form.requirements.split(',').map((item) => item.trim()).filter(Boolean) });
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal form-modal" role="dialog" aria-modal="true" aria-labelledby="internship-form-title">
        <div className="modal-heading"><div><span className="eyebrow">OPPORTUNITY DETAILS</span><h2 id="internship-form-title">{internship ? 'Edit internship' : 'Create an internship'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
        {error && <div className="form-error">{error}</div>}
        <form className="form-grid" onSubmit={submit}>
          <label>Role title<input required minLength="2" maxLength="160" value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="Product Design Intern" /></label>
          <label>Company<input required minLength="2" maxLength="160" value={form.company} onChange={(e) => update('company', e.target.value)} placeholder="Studio North" /></label>
          <label className="span-two">Description<textarea required minLength="10" maxLength="10000" rows="3" value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="What will the intern work on?" /></label>
          <label>Location<input required value={form.location} onChange={(e) => update('location', e.target.value)} placeholder="Remote / City" /></label>
          <label>Work style<select value={form.internshipType} onChange={(e) => update('internshipType', e.target.value)}><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-site</option></select></label>
          <label>Duration<input required value={form.duration} onChange={(e) => update('duration', e.target.value)} placeholder="12 weeks" /></label>
          <label>Stipend<input value={form.stipend} onChange={(e) => update('stipend', e.target.value)} placeholder="$1,000 / month" /></label>
          <label className="span-two">Requirements <span className="label-hint">Separate with commas</span><input value={form.requirements} onChange={(e) => update('requirements', e.target.value)} placeholder="Figma, Research, Prototyping" /></label>
          <label>Application deadline<input type="date" required value={form.applicationDeadline} onChange={(e) => update('applicationDeadline', e.target.value)} /></label>
          <label>Status<select value={form.status} onChange={(e) => update('status', e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
          <div className="form-actions span-two"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : internship ? 'Save changes' : 'Publish internship'}<span>↗</span></button></div>
        </form>
      </section>
    </div>
  );
}

function ApplyModal({ internship, onClose, onSubmit, busy }) {
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setError('');
    try { await onSubmit({ internshipId: internship.id, coverLetter, resumeUrl }); }
    catch (err) { setError(err.message); }
  }
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal form-modal apply-modal" role="dialog" aria-modal="true" aria-labelledby="apply-title">
        <div className="modal-heading"><div><span className="eyebrow">YOUR APPLICATION</span><h2 id="apply-title">Apply to {internship.company}</h2><p className="muted">{internship.title}</p></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
        {error && <div className="form-error">{error}</div>}
        <form className="form-stack" onSubmit={submit}><label>Cover letter<textarea required minLength="20" maxLength="5000" rows="7" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Tell them why this opportunity matters to you…" /><span className="label-hint">At least 20 characters · {coverLetter.length}/5000</span></label><label>Resume link <span className="label-hint">Optional</span><input type="url" value={resumeUrl} onChange={(e) => setResumeUrl(e.target.value)} placeholder="https://…" /></label><div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy || coverLetter.trim().length < 20}>{busy ? 'Submitting…' : 'Submit application'}<span>↗</span></button></div></form>
      </section>
    </div>
  );
}

function AccountModal({ user, onClose, onSaveName, onDeleteAccount, busy }) {
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  async function save(event) {
    event.preventDefault(); setError('');
    try { await onSaveName(name.trim()); }
    catch (err) { setError(err.message); }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal form-modal account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
      <div className="modal-heading"><div><span className="eyebrow">YOUR PROFILE</span><h2 id="account-title">Account settings</h2><p className="muted">Update the name shown on your Kizuna profile.</p></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form className="form-stack" onSubmit={save}><label>Email address<input type="email" value={user.email || ''} readOnly disabled aria-readonly="true" /></label><label>Your name<input autoComplete="name" required minLength="2" maxLength="100" value={name} onChange={(event) => setName(event.target.value)} /></label><div className="form-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy || name.trim() === user.name}>{busy ? 'Saving…' : 'Save name'}<span>↗</span></button></div></form>
      <div className="account-danger-zone"><h3>Delete account</h3><p>This permanently deletes your account and your applications.</p><button type="button" className="button button-danger" onClick={onDeleteAccount} disabled={busy}>Delete my account</button></div>
    </section>
  </div>;
}

function App() {
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(Boolean(localStorage.getItem('kizuna.token')));
  const [page, setPage] = useState('explore');
  const [internships, setInternships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, pages: 0 });
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [health, setHealth] = useState('checking');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState(null);
  const [editingInternship, setEditingInternship] = useState(undefined);
  const [applyingTo, setApplyingTo] = useState(null);
  const [notice, setNotice] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);

  function notify(message, kind = 'success') {
    setNotice({ message, kind });
    window.setTimeout(() => setNotice(null), 4200);
  }

  function signOut() {
    localStorage.removeItem('kizuna.token');
    setUser(null); setApplications([]); setPage('explore');
  }

  useEffect(() => {
    let alive = true;
    api.health().then(() => alive && setHealth('online')).catch(() => alive && setHealth('offline'));
    const timer = window.setInterval(() => api.health().then(() => alive && setHealth('online')).catch(() => alive && setHealth('offline')), 30000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => { signOut(); notify('Your session has expired. Please sign in again.', 'error'); };
    window.addEventListener('kizuna:unauthorized', onUnauthorized);
    return () => window.removeEventListener('kizuna:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (!user && page !== 'explore') setPage('explore');
  }, [user, page]);

  useEffect(() => {
    if (!localStorage.getItem('kizuna.token')) { setSessionLoading(false); return; }
    api.me().then((result) => setUser(result.data.user)).catch(() => localStorage.removeItem('kizuna.token')).finally(() => setSessionLoading(false));
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const internshipStatus = user?.role === 'admin' ? 'all' : 'active';
    const internshipTask = api.internships({ q: search, page: 1, limit: 50, status: internshipStatus });
    const applicationsTask = !user ? Promise.resolve(null) : user.role === 'admin' ? api.allApplications() : api.myApplications();
    Promise.all([internshipTask, applicationsTask]).then(([internshipResult, applicationResult]) => {
      if (!alive) return;
      setInternships(internshipResult.data.internships);
      setPagination(internshipResult.data.pagination);
      if (applicationResult) setApplications(applicationResult.data.applications);
    }).catch((error) => {
      if (alive) notify(error.message, 'error');
    }).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [user, search]);

  const activeApplications = useMemo(() => applications.filter((application) => application.status !== 'rejected').length, [applications]);
  const applicationsByInternship = useMemo(() => new Map(applications.map((application) => [application.internship.id, application])), [applications]);

  async function submitAuth(values) {
    setBusy(true);
    try {
      if (authMode === 'register') {
        await api.register(values);
        const result = await api.login({ email: values.email, password: values.password });
        localStorage.setItem('kizuna.token', result.data.token);
        setUser(result.data.user);
        setAuthMode(null);
        setPage('explore');
        notify('Welcome to Kizuna. Your account is ready.');
      } else {
        const result = await api.login(values);
        localStorage.setItem('kizuna.token', result.data.token);
        setUser(result.data.user);
        setAuthMode(null);
        setPage('explore');
        notify(`Welcome back, ${result.data.user.name.split(' ')[0]}.`);
      }
    } finally { setBusy(false); }
  }

  async function saveInternship(values) {
    setBusy(true);
    try {
      if (editingInternship) await api.updateInternship(editingInternship.id, values);
      else await api.createInternship(values);
      setEditingInternship(undefined);
      notify(editingInternship ? 'Internship updated.' : 'Internship published.');
      const result = await api.internships({ q: search, page: 1, limit: 50, status: 'all' });
      setInternships(result.data.internships);
    } finally { setBusy(false); }
  }

  async function removeInternship(internship) {
    if (!window.confirm(`Delete “${internship.title}”?`)) return;
    try {
      await api.deleteInternship(internship.id);
      setInternships((items) => items.filter((item) => item.id !== internship.id));
      notify('Internship deleted.');
    } catch (error) { notify(error.message, 'error'); }
  }

  async function submitApplication(values) {
    setBusy(true);
    try {
      await api.apply(values);
      setApplyingTo(null);
      setPage('applications');
      const result = await api.myApplications();
      setApplications(result.data.applications);
      notify('Application submitted. Good luck!');
    } finally { setBusy(false); }
  }

  async function changeApplicationStatus(id, status) {
    try {
      const result = await api.updateApplicationStatus(id, status);
      setApplications((items) => items.map((item) => item.id === id ? result.data.application : item));
      notify('Application status updated.');
    } catch (error) { notify(error.message, 'error'); }
  }

  async function saveMyName(name) {
    setBusy(true);
    try {
      const result = await api.updateMyName(name);
      setUser(result.data.user);
      setAccountOpen(false);
      notify('Your name was updated.');
    } finally { setBusy(false); }
  }

  async function deleteMyAccount() {
    if (!window.confirm('Delete your account and all of your applications? This cannot be undone.')) return;
    setBusy(true);
    try {
      await api.deleteMyAccount();
      signOut();
      setAccountOpen(false);
      notify('Your account and applications were deleted.');
    } catch (error) { notify(error.message, 'error'); }
    finally { setBusy(false); }
  }

  const isAdmin = user?.role === 'admin';
  const navItems = isAdmin
    ? [['explore', 'Opportunities', '⌕'], ['manage', 'Manage listings', '▤'], ['review', 'Applications', '↗']]
    : [['explore', 'Explore roles', '⌕'], ...(user ? [['applications', 'My applications', '↗']] : [])];

  if (sessionLoading) return <div className="boot-screen"><span className="brand-mark">k</span><span className="loader" /></div>;

  return (
    <div id="top" className="app-shell">
      <header className="topbar">
        <div className="topbar-inner"><Logo /><nav className="top-nav" aria-label="Main navigation">{navItems.map(([id, label]) => <button key={id} className={`nav-link ${page === id ? 'nav-active' : ''}`} onClick={() => setPage(id)}>{label}</button>)}</nav>
          <div className="topbar-right"><span className={`connection ${health}`}><i />{health === 'online' ? 'API connected' : health === 'offline' ? 'API offline' : 'Connecting'}</span>{user ? <div className="user-menu"><span className="avatar">{initials(user.name)}</span><span className="user-name">{user.name}</span><button className="text-button signout" onClick={() => setAccountOpen(true)}>Account</button><button className="text-button signout" onClick={signOut}>Sign out</button></div> : <button className="button button-dark button-small" onClick={() => setAuthMode('login')}>Sign in <span>↗</span></button>}</div>
        </div>
      </header>

      <main className="page-wrap">
        {page === 'explore' && <>
          <section className={`hero ${user ? 'hero-compact' : ''}`}>
            <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-line" />{isAdmin ? 'KIZUNA ADMIN WORKSPACE' : 'A GOOD PLACE TO BEGIN'}</span><h1>{isAdmin ? <>Create room<br />for <em>what’s next.</em></> : <>Your next chapter<br />starts <em>somewhere.</em></>}</h1><p>{isAdmin ? 'Shape opportunities that help people find their footing and grow into their next role.' : 'Find an internship that meets you where you are—and takes you somewhere new.'}</p>
              {!user && <div className="hero-actions"><button className="button button-primary" onClick={() => setAuthMode('register')}>Find your opportunity <span>↗</span></button><span className="hero-note">Thoughtful work. Real growth.</span></div>}
            </div>
            <div className="hero-visual" aria-hidden="true"><div className="visual-sun" /><div className="visual-arc arc-one" /><div className="visual-arc arc-two" /><div className="visual-shape shape-one" /><div className="visual-shape shape-two" /><div className="visual-shape shape-three" /><div className="visual-note"><span>✳</span><div><strong>Find your fit</strong><small>One good step at a time</small></div></div><div className="visual-caption">GROW AT YOUR OWN PACE</div></div>
            {user && <div className="welcome-strip"><span className="welcome-icon">✳</span><span>{isAdmin ? 'Your workspace is ready.' : `Good to see you, ${user.name.split(' ')[0]}.`}</span><span className="welcome-sub">{isAdmin ? 'Manage listings and review candidates.' : 'There are new possibilities waiting.'}</span></div>}
          </section>
          <section className="content-section" aria-labelledby="opportunities-title">
            <div className="section-heading"><div><span className="eyebrow">THE RIGHT PLACE, RIGHT NOW</span><h2 id="opportunities-title">{isAdmin ? 'All opportunities' : 'Open opportunities'} <span className="count-badge">{pagination.total}</span></h2><p>{isAdmin ? 'Keep listings useful, current, and welcoming.' : 'Small teams, big ideas, and room to learn.'}</p></div>{isAdmin && <button className="button button-primary" onClick={() => setEditingInternship(null)}>＋ New listing</button>}</div>
            <form className="search-bar" onSubmit={(event) => { event.preventDefault(); setSearch(searchText.trim()); }}><span className="search-icon">⌕</span><input aria-label="Search internships" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search roles, companies, or skills" /><button className="button button-dark button-small">Search <span>↗</span></button></form>
            {loading ? <LoadingState /> : internships.length ? <div className="internship-grid">{internships.map((internship) => <InternshipCard key={internship.id} internship={internship} application={user?.role === 'student' ? applicationsByInternship.get(internship.id) : undefined} isAdmin={isAdmin} isStudent={user?.role === 'student'} onApply={() => user ? setApplyingTo(internship) : setAuthMode('login')} onViewApplications={() => setPage('applications')} onEdit={setEditingInternship} onDelete={removeInternship} />)}</div> : <EmptyState title={search ? 'No roles found for that search.' : 'No opportunities just yet.'} detail={isAdmin ? 'Create a listing to make it visible here.' : 'Try another search, or check back soon.'} />}
            {pagination.pages > 1 && <div className="pagination"><span>Page {pagination.page} of {pagination.pages}</span><button className="button button-outline button-small" onClick={async () => { const next = await api.internships({ q: search, page: pagination.page + 1, limit: 50, status: isAdmin ? 'all' : undefined }); setInternships((items) => [...items, ...next.data.internships]); setPagination(next.data.pagination); }}>Load more opportunities</button></div>}
          </section>
          <section className="closing-callout"><div className="closing-symbol">✳</div><div><span className="eyebrow">A LITTLE MOMENTUM GOES A LONG WAY</span><h2>Curiosity is a great place to start.</h2><p>Make a profile, explore a few roles, and see where the conversation takes you.</p></div>{!user && <button className="button button-light" onClick={() => setAuthMode('register')}>Create your profile <span>↗</span></button>}</section>
        </>}

        {page === 'applications' && user?.role === 'student' && <section className="dashboard-section"><SectionTitle eyebrow="YOUR JOURNEY" title="My applications" subtitle="Keep an eye on the opportunities you’ve reached for." /><div className="summary-grid"><SummaryCard label="Applications sent" value={applications.length} note="Every first step counts" symbol="↗" /><SummaryCard label="In progress" value={activeApplications} note="Still moving forward" symbol="◷" /><SummaryCard label="Shortlisted" value={applications.filter((item) => item.status === 'shortlisted').length} note="A little momentum" symbol="✳" /><SummaryCard label="Working here" value={applications.filter((item) => item.status === 'hired').length} note="Hired roles" symbol="✓" /></div>{applications.length ? <div className="application-list">{applications.map((application) => <ApplicationCard key={application.id} application={application} />)}</div> : <EmptyState title="Your story starts with one application." detail="Explore the open roles and find one that feels right." action={<button className="button button-primary" onClick={() => setPage('explore')}>Explore opportunities ↗</button>} />}</section>}

        {page === 'manage' && isAdmin && <section className="dashboard-section"><SectionTitle eyebrow="OPPORTUNITY MANAGEMENT" title="Manage listings" subtitle="Keep every role accurate and open for the right amount of time." action={<button className="button button-primary" onClick={() => setEditingInternship(null)}>＋ New listing</button>} /><div className="management-toolbar"><span>{internships.length} listing{internships.length === 1 ? '' : 's'}</span><button className="text-button" onClick={() => setSearch('')}>Clear search</button></div>{internships.length ? <div className="internship-grid">{internships.map((internship) => <InternshipCard key={internship.id} internship={internship} isAdmin isStudent={false} onEdit={setEditingInternship} onDelete={removeInternship} />)}</div> : <EmptyState title="No listings yet" detail="Create an opportunity and it will appear here." action={<button className="button button-primary" onClick={() => setEditingInternship(null)}>Create a listing ↗</button>} />}</section>}

        {page === 'review' && isAdmin && <section className="dashboard-section"><SectionTitle eyebrow="CANDIDATE PIPELINE" title="Applications" subtitle="A thoughtful review can make someone’s next step possible." /><div className="review-summary"><div><strong>{applications.length}</strong><span>Total received</span></div><div><strong>{applications.filter((item) => item.status === 'pending').length}</strong><span>Need a first look</span></div><div><strong>{applications.filter((item) => item.status === 'shortlisted').length}</strong><span>Shortlisted</span></div><div><strong>{applications.filter((item) => item.status === 'hired').length}</strong><span>Hired</span></div></div>{applications.length ? <div className="application-list">{applications.map((application) => <ApplicationCard key={application.id} application={application} isAdmin onStatusChange={changeApplicationStatus} />)}</div> : <EmptyState title="No applications have arrived yet." detail="Applications will appear here once students apply to your active listings." />}</section>}

      </main>

      <footer className="footer"><Logo /><p>Good work grows from good connections.</p><span>© {new Date().getFullYear()} Kizuna</span></footer>
      {notice && <div className={`toast toast-${notice.kind}`} role="status"><span>{notice.kind === 'error' ? '!' : '✓'}</span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Dismiss">×</button></div>}
      {authMode && <AuthModal mode={authMode} onClose={() => setAuthMode(null)} onModeChange={setAuthMode} onSubmit={submitAuth} busy={busy} />}
      {editingInternship !== undefined && user?.role === 'admin' && <InternshipForm internship={editingInternship} onClose={() => setEditingInternship(undefined)} onSave={saveInternship} busy={busy} />}
      {applyingTo && <ApplyModal internship={applyingTo} onClose={() => setApplyingTo(null)} onSubmit={submitApplication} busy={busy} />}
      {accountOpen && user && <AccountModal user={user} onClose={() => setAccountOpen(false)} onSaveName={saveMyName} onDeleteAccount={deleteMyAccount} busy={busy} />}
    </div>
  );
}

function SectionTitle({ eyebrow, title, subtitle, action }) {
  return <div className="section-heading dashboard-title"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function SummaryCard({ label, value, note, symbol }) {
  return <article className="summary-card"><span className="summary-symbol">{symbol}</span><span className="summary-label">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

function LoadingState() {
  return <div className="loading-state"><span className="loader" /><p>Finding the right opportunities…</p></div>;
}

function EmptyState({ title, detail, action }) {
  return <div className="empty-state"><span className="empty-flower">✳</span><h3>{title}</h3><p>{detail}</p>{action}</div>;
}

export default App;
