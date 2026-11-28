import { FormEvent, useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronRight, Eye, EyeOff, HeartHandshake, ShieldCheck, X, Users, Clock3, ExternalLink, HandHeart } from 'lucide-react'

type Page = 'home'|'services'|'announcements'|'about'
type Sector = 'Youth'|'Women'|'Senior Citizens'|'Persons with Disability'|'Solo Parent'|'ERPat'|'Family & Community'
type Item = { id:string; title:string; summary:string; sector?:Sector; date?:string }
type Store = { hero:string; intro:string; about:string; commitment:string; services:Item[]; announcements:Item[]; theme?:string; coverPhoto?:string }

const EXTERNAL_URL='https://carmencebumswdo.com'
const ADMIN_RECOVERY_EMAIL='mswdo.carmencebu5@gmail.com'
const initialStore:Store={
  hero:'Supporting Lives. Building a Caring Community.',
  intro:'The Municipal Social Welfare and Development Office of Carmen, Cebu provides inclusive, responsive, and people-centered social services.',
  about:'The MSWDO of the Municipality of Carmen, Cebu is committed to protecting vulnerable sectors and strengthening families through programs, referrals, and community partnerships.',
  commitment:'We uphold dignity, accountability, and compassion while coordinating programs for youth, women, senior citizens, persons with disabilities, solo parents, ERPat, and families.',
  services:[
    {id:'1',title:'Assistance to Individuals in Crisis',summary:'Emergency support and referrals for qualified residents facing crisis situations.',sector:'Family & Community'},
    {id:'2',title:'Senior Citizens Welfare',summary:'Benefits, welfare activities, and support services for senior residents.',sector:'Senior Citizens'},
    {id:'3',title:'Youth Development and Protection',summary:'Leadership development, youth welfare, protection, and community opportunities for young residents.',sector:'Youth'},
    {id:'4',title:'Persons with Disability Program',summary:'Social inclusion, assistance, and referral services for persons with disabilities.',sector:'Persons with Disability'},
  ],
  announcements:[
    {id:'1',title:'PAMANA Senior Citizen Month Activity',summary:'Registration and program details are now available for qualified senior citizens.',sector:'Senior Citizens',date:'2026-11-20'},
    {id:'2',title:'Community Family Day',summary:'Join our upcoming family strengthening and wellness activity.',sector:'Family & Community',date:'2026-11-28'},
  ]
}

function loadStore(){
  try{
    const stored=JSON.parse(localStorage.getItem('mswdo-store')||'') as Store
    return {
      ...stored,
      services:stored.services.map(s=>({...s,sector:(s.sector as unknown as string)==='Children'?'Youth':s.sector})),
      announcements:stored.announcements.map(a=>({...a,sector:(a.sector as unknown as string)==='Children'?'Youth':a.sector}))
    }
  }catch{return initialStore}
}

export default function App(){
  const [page,setPage]=useState<Page>((location.hash.slice(1)||'home') as Page)
  const [store,setStore]=useState<Store>(loadStore)
  const [admin,setAdmin]=useState(sessionStorage.getItem('mswdo-admin')==='true')
  const [loginOpen,setLoginOpen]=useState(false)
  const [mobile,setMobile]=useState(false)
  const [application,setApplication]=useState<Item|null>(null)
  const [creatingService,setCreatingService]=useState(false)
  const [creatingAnnouncement,setCreatingAnnouncement]=useState(false)
  const [syncStatus,setSyncStatus]=useState<'Local'|'Syncing'|'Published'|'Offline'>('Local')
  const remoteLoaded=useRef(false)

  useEffect(()=>{const h=()=>setPage((location.hash.slice(1)||'home') as Page);window.addEventListener('hashchange',h);return()=>window.removeEventListener('hashchange',h)},[])
  const navigate=(p:Page)=>{location.hash=p;setPage(p);setMobile(false);window.scrollTo({top:0,behavior:'smooth'})}

  const openCreate=(kind:'services'|'announcements')=>{kind==='services'?setCreatingService(true):setCreatingAnnouncement(true)}

  useEffect(()=>{
    let active=true
    fetch('/api/content',{cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(data=>{
        if(!active)return
        if(data&&(data.hero||data.services||data.announcements||data.about)){setStore({...initialStore,...data});setSyncStatus('Published')}
        else setSyncStatus('Offline')
        remoteLoaded.current=true
      })
      .catch(()=>{if(active){setSyncStatus('Offline');remoteLoaded.current=true}})
    return()=>{active=false}
  },[])

  useEffect(()=>{
    if(!remoteLoaded.current)return
    localStorage.setItem('mswdo-store',JSON.stringify(store))
    const timer=window.setTimeout(async()=>{
      setSyncStatus('Syncing')
      try{
        const response=await fetch('/api/content',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(store)})
        setSyncStatus(response.ok?'Published':'Offline')
      }catch{setSyncStatus('Offline')}
    },700)
    return()=>window.clearTimeout(timer)
  },[store])

  useEffect(()=>{
    const theme=localStorage.getItem('mswdo-theme')
    if(theme)document.documentElement.dataset.theme=theme
    const cover=localStorage.getItem('mswdo-cover-photo')
    if(cover)document.documentElement.style.setProperty('--cover-photo',`url(${cover})`)
  },[])

  useEffect(()=>{
    if((page as string)==='admin'&&!admin){navigate('home')}
  },[page,admin])

  return <div className="app">
    {!(admin && (page as string)==='admin')&&<header>
      <button className="brand" onClick={()=>navigate('home')} aria-label="Go to homepage">
        <div className="seal"><img src="/carmen-lgu-logo.png" alt="Municipality of Carmen LGU logo" /></div>
        <div><strong>MSWDO</strong><span>Municipality of Carmen, Cebu</span></div>
      </button>
      <nav aria-label="Main navigation">
        {(['home','services','announcements','about'] as Page[]).map(p=><button key={p} className={page===p?'active':''} onClick={()=>navigate(p)}>{p==='announcements'?'Announcement':p[0].toUpperCase()+p.slice(1)}</button>)}
      </nav>
      {!admin&&<button className="admin-link" onClick={()=>setLoginOpen(true)}>Admin Login</button>}
    </header>}
    <main>
      {page==='home'&&<Home store={store} navigate={navigate} openApplication={setApplication}/>} 
      {page==='services'&&<Services services={store.services} openApplication={setApplication}/>} 
      {page==='announcements'&&<Announcements items={store.announcements} openApplication={setApplication}/>} 
      {page==='about'&&<About store={store}/>} 
      {(page as string)==='admin'&&admin&&<Admin store={store} setStore={setStore} syncStatus={syncStatus} logout={()=>{sessionStorage.removeItem('mswdo-admin');setAdmin(false);navigate('home')}}/>}
    </main>

    {!(admin && (page as string)==='admin')&&<footer><div><strong>MSWDO Carmen, Cebu</strong><p>Municipal Compound, Carmen, Cebu</p></div><p>© 2026 Municipal Social Welfare and Development Office</p></footer>}
    {loginOpen&&<Login onClose={()=>setLoginOpen(false)} onSuccess={()=>{sessionStorage.setItem('mswdo-admin','true');setAdmin(true);setLoginOpen(false);navigate('admin' as Page)}}/>}
    {application&&<ApplicationModal item={application} onClose={()=>setApplication(null)}/>} 
    {creatingService&&<CreateItemModal kind="services" onClose={()=>setCreatingService(false)} onCreate={item=>{setStore(s=>({...s,services:[item,...s.services]}));setCreatingService(false)}}/>}
    {creatingAnnouncement&&<CreateItemModal kind="announcements" onClose={()=>setCreatingAnnouncement(false)} onCreate={item=>{setStore(s=>({...s,announcements:[item,...s.announcements]}));setCreatingAnnouncement(false)}}/>}
  </div>
}

function Home({store,navigate,openApplication}:{store:Store;navigate:(p:Page)=>void;openApplication:(i:Item)=>void}){
  return <>
    <section className="hero"><div><span className="eyebrow">Municipal Social Welfare & Development Office</span><h1>{store.hero}</h1><p>{store.intro}</p><div className="hero-actions"><button className="primary" onClick={()=>navigate('services')}>Explore Services <ChevronRight size={18}/></button><button className="secondary" onClick={()=>navigate('announcements')}>View Updates</button></div></div></section>
    <section className="quick-stats" aria-label="MSWDO highlights">
      <article><div className="stat-icon"><Users size={22}/></div><div><strong>4+</strong><span>Priority Sectors</span></div></article>
      <article><div className="stat-icon"><Clock3 size={22}/></div><div><strong>24/7</strong><span>Public Information Access</span></div></article>
      <article><div className="stat-icon"><ExternalLink size={22}/></div><div><strong>1</strong><span>Trusted Application Portal</span></div></article>
      <article><div className="stat-icon"><HandHeart size={22}/></div><div><strong>100%</strong><span>Community Focused</span></div></article>
    </section>
    <section className="section"><div className="section-head"><div><span>WHAT WE OFFER</span><h2>Services for Every Sector</h2></div><button className="text-button" onClick={()=>navigate('services')}>View all services →</button></div><div className="cards">{store.services.slice(0,3).map(s=><article className="card" key={s.id}><div className="card-icon"><HeartHandshake/></div><span className="sector">{s.sector}</span><h3>{s.title}</h3><p>{s.summary}</p><button onClick={()=>openApplication(s)}>Apply / Inquire <ChevronRight size={16}/></button></article>)}</div></section>
    <section className="notice-band"><div><CalendarDays/><div><span>LATEST UPDATE</span><h3>{store.announcements[0]?.title||'No new announcements'}</h3></div></div><button className="secondary light" onClick={()=>navigate('announcements')}>View Announcement</button></section>
  </>
}

function Services({services,openApplication}:{services:Item[];openApplication:(i:Item)=>void}){return <section className="page-section"><PageHeading eyebrow="OUR SERVICES" title="Programs and Assistance"/><div className="cards wide">{services.map(s=>{const sector=String(s.sector||'').toLowerCase();const eligible=['senior citizens','senior citizen','pwd','persons with disability','person with disability','women','youth'].includes(sector);return <article className="card" key={s.id}><div className="sector">{s.sector}</div><h3>{s.title}</h3><p>{s.summary}</p><button onClick={()=>openApplication(s)}>{eligible?'Apply or register':'Application information'} <ChevronRight size={16}/></button></article>})}</div></section>}
function Announcements({items,openApplication}:{items:Item[];openApplication:(i:Item)=>void}){return <section className="page-section"><PageHeading eyebrow="COMMUNITY UPDATES" title="Announcements"/><div className="announcement-list">{items.map(a=>{const sector=String(a.sector||'').toLowerCase();const eligible=['senior citizens','senior citizen','pwd','persons with disability','person with disability','women','youth'].includes(sector);return <article key={a.id}><div className="date"><CalendarDays/><span>{a.date?new Date(a.date+'T00:00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}):'Updated'}</span></div><div><span className="sector">{a.sector}</span><h3>{a.title}</h3><p>{a.summary}</p><button className="text-button" onClick={()=>openApplication(a)}>{eligible?'View application steps':'View office application guidance'} →</button></div></article>})}</div></section>}
function About({store}:{store:Store}){return <section className="page-section"><PageHeading eyebrow="ABOUT US" title="Our Mission of Service"/><div className="about-grid"><div className="about-panel"><ShieldCheck/><h3>About MSWDO</h3><p>{store.about}</p></div><div><h3>Our Commitment</h3><p>{store.commitment||initialStore.commitment}</p></div></div></section>}
function PageHeading({eyebrow,title}:{eyebrow:string;title:string}){return <div className="page-heading"><span>{eyebrow}</span><h1>{title}</h1></div>}

function ApplicationModal({item,onClose}:{item:Item;onClose:()=>void}){
  const sector=String(item.sector||'').trim().toLowerCase()
  const eligible=['senior citizens','senior citizen','pwd','persons with disability','person with disability','women','youth'].includes(sector)
  const proceed=()=>{window.open(EXTERNAL_URL,'_blank','noopener,noreferrer');onClose()}

  return <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="application-title">
    <button className="modal-close" onClick={onClose} aria-label="Close"><X/></button>
    <span className="eyebrow">APPLICATION GUIDE</span>
    <h2 id="application-title">{eligible?'Before you apply':'Visit the MSWDO Office'}</h2>
    <p>{eligible?<>Please follow these steps for <strong>{item.title}</strong>.</>:<>For <strong>{item.title}</strong>, please visit the Municipal Social Welfare and Development Office for assistance and application.</>}</p>
    {eligible?<ol><li>Prepare a valid ID and any documents requested for your sector.</li><li>Complete the online registration form carefully.</li><li>Wait for the MSWDO office to verify your submitted information.</li></ol>:<ol><li>Prepare a valid ID and any available supporting documents.</li><li>Proceed to the MSWDO office during office hours.</li><li>Request assistance from the social worker assigned to your sector.</li></ol>}
    <div className="modal-actions"><button className="secondary" onClick={onClose}>Close</button>{eligible&&<button className="primary" onClick={proceed}>Proceed to carmencebumswdo.com</button>}</div>
  </div></div>
}

function Login({onClose,onSuccess}:{onClose:()=>void;onSuccess:()=>void}){
  const [error,setError]=useState('')
  const [recovering,setRecovering]=useState(false)
  const [recoveryStep,setRecoveryStep]=useState<'email'|'code'|'password'>('email')
  const [recoveryCode,setRecoveryCode]=useState('')
  const [enteredCode,setEnteredCode]=useState('')
  const [passwordVisible,setPasswordVisible]=useState(false)

  const submit=(e:FormEvent)=>{
    e.preventDefault()
    const f=new FormData(e.target as HTMLFormElement)
    let account={username:'admin',password:'admin123',email:ADMIN_RECOVERY_EMAIL}
    try{account={...account,...JSON.parse(localStorage.getItem('mswdo-admin-account')||'{}')}}catch{}
    if(f.get('username')===account.username&&f.get('password')===account.password){onSuccess()}
    else setError('Invalid administrator credentials.')
  }

  const sendCode=(e:FormEvent)=>{
    e.preventDefault()
    const email=String(new FormData(e.target as HTMLFormElement).get('email')||'').trim().toLowerCase()
    const account=JSON.parse(localStorage.getItem('mswdo-admin-account')||'{"username":"admin","password":"admin123","email":"'+ADMIN_RECOVERY_EMAIL+'"}')
    if(email!==String(account.email).toLowerCase()){setError('No administrator account uses that recovery email.');return}
    const code=String(Math.floor(100000+Math.random()*900000));setRecoveryCode(code);setEnteredCode('');setError('');setRecoveryStep('code')
  }

  const verifyCode=(e:FormEvent)=>{
    e.preventDefault()
    if(enteredCode!==recoveryCode){setError('The recovery code is incorrect.');return}
    setError('');setRecoveryStep('password')
  }

  const resetPassword=(e:FormEvent)=>{
    e.preventDefault()
    const f=new FormData(e.target as HTMLFormElement)
    const password=String(f.get('password')||'');const confirmation=String(f.get('confirmation')||'')
    if(password.length<8){setError('Password must be at least 8 characters.');return}
    if(password!==confirmation){setError('Passwords do not match.');return}
    const account=JSON.parse(localStorage.getItem('mswdo-admin-account')||'{"username":"admin","email":"'+ADMIN_RECOVERY_EMAIL+'"}')
    localStorage.setItem('mswdo-admin-account',JSON.stringify({...account,password}))
    setRecovering(false);setRecoveryStep('email');setError('Password updated. Please sign in.')
  }

  return <div className="modal-backdrop"><div className="modal login-modal">
    <button className="modal-close" onClick={onClose} aria-label="Close"><X/></button>
    <div className="login-icon"><ShieldCheck/></div>
    <h2>{recovering?'Recover Administrator Access':'Administrator Login'}</h2>

    {!recovering&&<><p>Access the content management dashboard.</p><form onSubmit={submit}>
      <label>Username<input name="username" required autoComplete="username"/></label>
      <label>Password<div className="password-field"><input name="password" type={passwordVisible?'text':'password'} required autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setPasswordVisible(v=>!v)} aria-label={passwordVisible?'Hide password':'Show password'}>{passwordVisible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {error&&<small className={error.startsWith('Password updated')?'success':'error'}>{error}</small>}
      <button className="primary full" type="submit">Sign in</button>
    </form><button className="forgot-button" onClick={()=>{setRecovering(true);setError('')}}>Forgot password?</button></>}

    {recovering&&recoveryStep==='email'&&<><p>Enter the administrator recovery email.</p><form onSubmit={sendCode}>
      <label>Recovery email<input name="email" type="email" value={ADMIN_RECOVERY_EMAIL} required autoComplete="email" readOnly/></label>
      {error&&<small className="error">{error}</small>}<button className="primary full" type="submit">Send recovery code</button>
    </form><button className="forgot-button" onClick={()=>{setRecovering(false);setError('')}}>Back to login</button></>}

    {recovering&&recoveryStep==='code'&&<><p>For this demo, enter the recovery code shown below.</p><div className="recovery-code"><span>Demo recovery code</span><strong>{recoveryCode}</strong></div><form onSubmit={verifyCode}>
      <label>6-digit code<input value={enteredCode} onChange={e=>setEnteredCode(e.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" required/></label>
      {error&&<small className="error">{error}</small>}<button className="primary full" type="submit">Verify code</button>
    </form><button className="forgot-button" onClick={()=>setRecoveryStep('email')}>Use another email</button></>}

    {recovering&&recoveryStep==='password'&&<><p>Create a new administrator password.</p><form onSubmit={resetPassword}>
      <label>New password<input name="password" type="password" minLength={8} required autoComplete="new-password"/></label>
      <label>Confirm password<input name="confirmation" type="password" minLength={8} required autoComplete="new-password"/></label>
      {error&&<small className="error">{error}</small>}<button className="primary full" type="submit">Reset password</button>
    </form><button className="forgot-button" onClick={()=>{setRecovering(false);setError('')}}>Cancel recovery</button></>}
  </div></div>
}

function Admin({store,setStore,syncStatus,logout}:{store:Store;setStore:(s:Store)=>void;syncStatus:'Local'|'Syncing'|'Published'|'Offline';logout:()=>void}){
  const [tab,setTab]=useState<'home'|'services'|'announcements'|'about'|'profile'>('home')
  const [createKind,setCreateKind]=useState<'services'|'announcements'|null>(null)
  const update=(patch:Partial<Store>)=>setStore({...store,...patch})
  const remove=(kind:'services'|'announcements',id:string)=>{if(confirm('Delete this item?'))update({[kind]:store[kind].filter(i=>i.id!==id)})}

  return <>
    <section className="admin admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><div className="admin-brand-mark">M</div><div><strong>MSWDO</strong><span>Administration</span></div></div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <button className={tab==='home'?'active':''} onClick={()=>setTab('home')}>Homepage</button>
          <button className={tab==='services'?'active':''} onClick={()=>setTab('services')}>Services</button>
          <button className={tab==='announcements'?'active':''} onClick={()=>setTab('announcements')}>Announcements</button>
          <button className={tab==='about'?'active':''} onClick={()=>setTab('about')}>About</button>
          <button className={tab==='profile'?'active':''} onClick={()=>setTab('profile')}>Profile</button>
        </nav>
        <button className="logout" onClick={logout}>Log out</button>
      </aside>
      <div className="admin-content admin-main">
        <div className="admin-workspace-heading"><div><span className="admin-kicker">MSWDO CONTENT MANAGEMENT</span><h1>{tab==='profile'?'Administrator Profile':`Manage ${tab==='announcements'?'Announcements':tab[0].toUpperCase()+tab.slice(1)}`}</h1><p>{tab==='home'?'Update the public homepage headline and introduction.':tab==='services'?'Create, publish, and remove public services.':tab==='announcements'?'Manage the latest community announcements.':tab==='about'?'Edit and preview the office About page.':'Manage administrator security, appearance, and homepage cover.'}</p></div><span className="sync-status">● {syncStatus}</span></div>
        {tab==='home'&&<div className="form-grid"><label>Homepage headline<textarea value={store.hero} onChange={e=>update({hero:e.target.value})}/></label><label>Homepage introduction<textarea value={store.intro} onChange={e=>update({intro:e.target.value})}/></label></div>}
        {tab==='about'&&<div className="about-editor"><section className="editor-card"><div className="editor-card-heading"><div><span>PAGE CONTENT</span><h2>About MSWDO</h2></div><span className="draft-badge">Live preview</span></div><label>About MSWDO<textarea value={store.about} onChange={e=>update({about:e.target.value})} placeholder="Describe the office, mission, and services..."/></label><label>Our Commitment<textarea value={store.commitment||''} onChange={e=>update({commitment:e.target.value})} placeholder="Describe the office commitment..."/></label><div className="editor-footer"><span>{store.about.length+String(store.commitment||'').length} characters</span><button type="button" className="primary" onClick={()=>window.location.hash='about'}>Preview Public Page</button></div></section><aside className="about-preview"><div className="preview-header"><ShieldCheck size={28}/><span>MSWDO Carmen</span></div><h3>About MSWDO</h3><p>{store.about||'Enter About MSWDO content to preview it here.'}</p><h3>Our Commitment</h3><p>{store.commitment||'Enter Our Commitment content to preview it here.'}</p></aside></div>}
        {(tab==='services'||tab==='announcements')&&<>
          <button className="primary" onClick={()=>setCreateKind(tab)}>+ Create {tab==='services'?'Service':'Announcement'}</button>
          <div className="admin-list">{store[tab].map(i=><article key={i.id}><div><h3>{i.title}</h3><p>{i.summary}</p><span className="sector">{i.sector}</span></div><button onClick={()=>remove(tab,i.id)} className="delete">Delete</button></article>)}</div>
        </>}
        {tab==='profile'&&<div className="profile-settings">
          <section><h2>Administrator Password</h2><ProfilePassword/></section>
          <section><h2>System Color Theme</h2><div className="theme-options">
            {(['blue','navy','sky','teal','slate','royal'] as const).map(theme=><button key={theme} type="button" onClick={()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('mswdo-theme',theme);update({theme})}}><span className={`theme-swatch ${theme}`}></span>{theme[0].toUpperCase()+theme.slice(1)}</button>)}
          </div></section>
          <section><h2>Homepage Cover Photo</h2><label className="upload-area"><span>Choose a cover photo</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>5*1024*1024){alert('Please choose an image smaller than 5 MB.');return}const reader=new FileReader();reader.onload=()=>{const cover=String(reader.result);localStorage.setItem('mswdo-cover-photo',cover);document.documentElement.style.setProperty('--cover-photo',`url(${cover})`);update({coverPhoto:cover})};reader.readAsDataURL(file)}} /></label>{store.coverPhoto&&<div className="cover-preview"><img src={store.coverPhoto} alt="Homepage cover preview"/><button type="button" className="delete" onClick={()=>{localStorage.removeItem('mswdo-cover-photo');document.documentElement.style.removeProperty('--cover-photo');update({coverPhoto:''})}}>Remove Cover</button></div>}</section>
        </div>}
      </div>
    </section>
    {createKind&&<CreateItemModal kind={createKind} onClose={()=>setCreateKind(null)} onCreate={item=>{update({[createKind]:[item,...store[createKind]]});setCreateKind(null)}}/>}
  </>
}

function CreateItemModal({kind,onClose,onCreate}:{kind:'services'|'announcements';onClose:()=>void;onCreate:(item:Item)=>void}){
  const submit=(e:FormEvent)=>{
    e.preventDefault()
    const f=new FormData(e.target as HTMLFormElement)
    onCreate({
      id:crypto.randomUUID(),
      title:String(f.get('title')||'').trim(),
      summary:String(f.get('content')||'').trim(),
      sector:String(f.get('sector')||'Family & Community') as Sector,
      date:kind==='announcements'?new Date().toISOString().slice(0,10):undefined,
    })
  }
  return <div className="modal-backdrop"><div className="modal create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
    <button className="modal-close" onClick={onClose} aria-label="Close"><X/></button>
    <span className="eyebrow">ADMIN CONTENT</span>
    <h2 id="create-title">Create {kind==='services'?'Service':'Announcement'}</h2>
    <p>Complete the fields below, then publish the {kind==='services'?'service':'announcement'}.</p>
    <form onSubmit={submit}>
      <label>Title<input name="title" placeholder={kind==='services'?'e.g. Assistance to Individuals in Crisis':'e.g. Community Family Day'} required maxLength={120}/></label>
      <label>Content<textarea name="content" placeholder="Enter the full description or details..." required minLength={5} maxLength={2000}/></label>
      <label>Selected sector<select name="sector" defaultValue="Family & Community"><option>Youth</option><option>Women</option><option>Senior Citizens</option><option>Persons with Disability</option><option>Solo Parent</option><option>ERPat</option><option>Family & Community</option></select></label>
      <div className="modal-actions"><button className="secondary" type="button" onClick={onClose}>Cancel</button><button className="primary" type="submit">Publish {kind==='services'?'Service':'Announcement'}</button></div>
    </form>
  </div></div>
}

function ProfilePassword(){
  const [visible,setVisible]=useState(false)
  const [message,setMessage]=useState('')
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    const form=e.currentTarget
    const f=new FormData(form)
    const password=String(f.get('password')||'')
    const confirm=String(f.get('confirm')||'')
    const current=String(f.get('current')||'')
    const account=JSON.parse(localStorage.getItem('mswdo-admin-account')||'{"username":"admin","password":"admin123","email":"'+ADMIN_RECOVERY_EMAIL+'"}')
    if(current!==account.password){setMessage('Current password is incorrect.');return}
    if(password.length<8){setMessage('Password must be at least 8 characters.');return}
    if(password!==confirm){setMessage('Passwords do not match.');return}
    localStorage.setItem('mswdo-admin-account',JSON.stringify({...account,password}))
    form.reset();setMessage('Password updated successfully.')
  }
  return <form className="password-update-form" onSubmit={submit}><label>Current password<input name="current" type="password" required autoComplete="current-password"/></label><label>New password<div className="password-field"><input name="password" type={visible?'text':'password'} minLength={8} required/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label><label>Confirm password<div className="password-field"><input name="confirm" type={visible?'text':'password'} minLength={8} required/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{message&&<small className={message.includes('successfully')?'success':'error'}>{message}</small>}<button className="primary" type="submit">Update Password</button></form>
}
