import { FormEvent, useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronRight, Eye, EyeOff, HeartHandshake, ShieldCheck, X, Users, Clock3, ExternalLink, HandHeart, House, BriefcaseBusiness, Megaphone, Info, LockKeyhole, LogOut } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { supabase, hasSupabase } from './supabase'

type Page = 'home'|'services'|'announcements'|'about'
type Sector = 'Youth'|'Women'|'Senior Citizens'|'Persons with Disability'|'Solo Parent'|'ERPat'|'Family & Community'
type Item = { id:string; title:string; summary:string; sector?:Sector; date?:string }
type Store = { hero:string; intro:string; about:string; commitment:string; services:Item[]; announcements:Item[]; theme?:string; coverPhoto?:string }

const EXTERNAL_URL='https://carmencebumswdo.com'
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
  const [admin,setAdmin]=useState(false)
  const [authReady,setAuthReady]=useState(false)
  const [loginOpen,setLoginOpen]=useState(false)
  const [recoveryRequired,setRecoveryRequired]=useState(false)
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
    if(!supabase){setAuthReady(true);return}
    const client=supabase
    let active=true
    const restoreAdmin=async(session:Session|null)=>{
      if(!session){setAdmin(false);setAuthReady(true);return}
      const {data,error}=await client.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle()
      if(!active)return
      if(error)console.error('Unable to verify administrator access.',error)
      setAdmin(Boolean(data))
      setAuthReady(true)
    }
    const {data:{subscription}}=client.auth.onAuthStateChange((event,session)=>{
      if(!active)return
      if(event==='PASSWORD_RECOVERY'){setRecoveryRequired(true);setLoginOpen(true)}
      if(!session){setAdmin(false);setAuthReady(true);return}
      setAuthReady(false)
      window.setTimeout(()=>{if(active)void restoreAdmin(session)},0)
    })
    client.auth.getSession().then(({data,error})=>{
      if(!active)return
      if(error){console.error('Unable to restore the Supabase session.',error);setAuthReady(true);return}
      void restoreAdmin(data.session)
    })
    return()=>{active=false;subscription.unsubscribe()}
  },[])

  useEffect(()=>{
    let active=true
    const load=async()=>{
      if(!hasSupabase||!supabase){setSyncStatus('Offline');remoteLoaded.current=true;return}
      const {data,error}=await supabase.from('site_content').select('data').eq('id','main').maybeSingle()
      if(!active)return
      if(!error&&data?.data&&typeof data.data==='object'){setStore({...initialStore,...data.data as Partial<Store>});setSyncStatus('Published')}
      else setSyncStatus('Offline')
      remoteLoaded.current=true
    }
    load()
    return()=>{active=false}
  },[])

  useEffect(()=>{
    if(!remoteLoaded.current)return
    localStorage.setItem('mswdo-store',JSON.stringify(store))
    if(!admin)return
    const timer=window.setTimeout(async()=>{
      setSyncStatus('Syncing')
      if(!hasSupabase||!supabase){setSyncStatus('Offline');return}
      const {error}=await supabase.from('site_content').upsert({id:'main',data:store,updated_at:new Date().toISOString()},{onConflict:'id'})
      setSyncStatus(error?'Offline':'Published')
    },700)
    return()=>window.clearTimeout(timer)
  },[store,admin])

  useEffect(()=>{
    const cover=localStorage.getItem('mswdo-cover-photo')
    if(cover)document.documentElement.style.setProperty('--cover-photo',`url(${cover})`)
  },[])

  useEffect(()=>{
    if((page as string)==='admin'&&authReady&&!admin){navigate('home')}
  },[page,admin,authReady])

  const logout=async()=>{
    if(!supabase)return
    const {error}=await supabase.auth.signOut()
    if(error){window.alert(`Unable to log out: ${error.message}`);return}
    setAdmin(false)
    navigate('home')
  }

  return <div className="app">
    {!(admin && (page as string)==='admin')&&<header>
      <button className="brand" onClick={()=>navigate('home')} aria-label="Go to homepage">
        <div className="seal"><img src="/carmen-lgu-logo.png" alt="Municipality of Carmen LGU logo" /></div>
        <div><strong>MSWDO</strong><span>Municipality of Carmen, Cebu</span></div>
      </button>
      <nav aria-label="Main navigation">
        {(['home','services','announcements','about'] as Page[]).map(p=><button key={p} className={page===p?'active':''} onClick={()=>navigate(p)}>{p==='announcements'?'Announcement':p[0].toUpperCase()+p.slice(1)}</button>)}
      </nav>
      <button
        className="admin-link"
        onClick={()=>setLoginOpen(true)}
        aria-label="Open administrator login"
      >
        Admin
      </button>
    </header>}
    <main>
      {page==='home'&&<Home store={store} navigate={navigate} openApplication={setApplication}/>} 
      {page==='services'&&<Services services={store.services} openApplication={setApplication}/>} 
      {page==='announcements'&&<Announcements items={store.announcements} openApplication={setApplication}/>} 
      {page==='about'&&<About store={store}/>} 
      {(page as string)==='admin'&&admin&&<Admin store={store} setStore={setStore} syncStatus={syncStatus} logout={logout}/>}
    </main>

    {!(admin && (page as string)==='admin')&&<footer><div><strong>MSWDO Carmen, Cebu</strong><p>Municipal Compound, Carmen, Cebu</p></div><p>© 2026 Municipal Social Welfare and Development Office</p></footer>}
    {loginOpen&&<Login key={recoveryRequired?'recovery':'login'} startRecovery={recoveryRequired} onClose={()=>{setLoginOpen(false);setRecoveryRequired(false)}} onRecoveryComplete={()=>setRecoveryRequired(false)} onSuccess={()=>{setAdmin(true);setLoginOpen(false);setRecoveryRequired(false);navigate('admin' as Page)}}/>}
    {application&&<ApplicationModal item={application} onClose={()=>setApplication(null)}/>} 
    {creatingService&&<CreateItemModal kind="services" onClose={()=>setCreatingService(false)} onCreate={item=>{setStore(s=>({...s,services:[item,...s.services]}));setCreatingService(false)}}/>}
    {creatingAnnouncement&&<CreateItemModal kind="announcements" onClose={()=>setCreatingAnnouncement(false)} onCreate={item=>{setStore(s=>({...s,announcements:[item,...s.announcements]}));setCreatingAnnouncement(false)}}/>}
  </div>
}

function Home({store,navigate,openApplication}:{store:Store;navigate:(p:Page)=>void;openApplication:(i:Item)=>void}){
  return <>
    <section className="hero"><div><span className="eyebrow">Municipal Social Welfare & Development Office</span><h1>{store.hero}</h1><p>{store.intro}</p><div className="hero-actions"><button className="primary" onClick={()=>navigate('services')}>Explore Services <ChevronRight size={18}/></button><button className="secondary" onClick={()=>navigate('announcements')}>View Updates</button></div></div></section>
    <section className="quick-stats" aria-label="MSWDO highlights">
      <div className="quick-stats-heading"><span>OFFICE HIGHLIGHTS</span><h2>MSWDO at a Glance</h2></div>
      <article><div className="stat-icon"><Users size={20}/></div><div className="stat-copy"><strong>4+</strong><span>Priority Sectors</span></div></article>
      <article><div className="stat-icon"><Clock3 size={20}/></div><div className="stat-copy"><strong>24/7</strong><span>Public Information Access</span></div></article>
      <article><div className="stat-icon"><ExternalLink size={20}/></div><div className="stat-copy"><strong>1</strong><span>Trusted Application Portal</span></div></article>
      <article><div className="stat-icon"><HandHeart size={20}/></div><div className="stat-copy"><strong>100%</strong><span>Community Focused</span></div></article>
    </section>
    <section className="section"><div className="section-head"><div><span>WHAT WE OFFER</span><h2>Services for Every Sector</h2></div><button className="text-button" onClick={()=>navigate('services')}>View all services →</button></div><div className="cards">{store.services.slice(0,3).map(s=><article className="card" key={s.id}><div className="card-icon"><HeartHandshake/></div><span className="sector">{s.sector}</span><h3>{s.title}</h3><p>{s.summary}</p><button onClick={()=>openApplication(s)}>Apply / Inquire <ChevronRight size={16}/></button></article>)}</div></section>
    <section className="notice-band"><div><CalendarDays/><div><span>LATEST UPDATE</span><h3>{store.announcements[0]?.title||'No new announcements'}</h3></div></div><button className="secondary light" onClick={()=>navigate('announcements')} aria-label="View all announcements">View Announcement <ChevronRight size={18}/></button></section>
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

function Login({onClose,onSuccess,onRecoveryComplete,startRecovery}:{onClose:()=>void;onSuccess:()=>void;onRecoveryComplete:()=>void;startRecovery:boolean}){
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [recovering,setRecovering]=useState(startRecovery)
  const [recoveryStep,setRecoveryStep]=useState<'email'|'password'>(startRecovery?'password':'email')
  const [passwordVisible,setPasswordVisible]=useState(false)
  const [busy,setBusy]=useState(false)
  const [passwordUpdated,setPasswordUpdated]=useState(false)
  const [recoveryAuthorized,setRecoveryAuthorized]=useState(false)

  const submit=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    if(!supabase){setError('Supabase is not configured. Add the project URL and anonymous key to .env.local.');return}
    const f=new FormData(e.currentTarget)
    const email=String(f.get('email')||'').trim().toLowerCase()
    const password=String(f.get('password')||'')
    setBusy(true);setError('');setNotice('')
    const {data,error}=await supabase.auth.signInWithPassword({email,password})
    if(error){setBusy(false);setError(error.message==='Invalid login credentials'?'Invalid email or password.':error.message);return}
    const {data:administrator,error:accessError}=await supabase.from('admin_users').select('user_id').eq('user_id',data.user.id).maybeSingle()
    if(accessError||!administrator){
      const {error:signOutError}=await supabase.auth.signOut()
      if(signOutError)console.error('Unable to close an unauthorized Supabase session.',signOutError)
      setBusy(false)
      setError(accessError?`Unable to verify administrator access: ${accessError.message}`:'This account is not authorized to manage the site.')
      return
    }
    setBusy(false)
    onSuccess()
  }

  const sendRecoveryLink=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    if(!supabase){setError('Supabase is not configured. Add the project URL and anonymous key to .env.local.');return}
    const email=String(new FormData(e.currentTarget).get('email')||'').trim().toLowerCase()
    setBusy(true);setError('');setNotice('')
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin})
    setBusy(false)
    if(error){setError(error.message);return}
    setNotice('If this email belongs to an administrator account, a password reset link is on its way.')
  }

  const resetPassword=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    if(!supabase){setError('Supabase is not configured. Add the project URL and anonymous key to .env.local.');return}
    const f=new FormData(e.currentTarget)
    const password=String(f.get('password')||'');const confirmation=String(f.get('confirmation')||'')
    if(password.length<8){setError('Password must be at least 8 characters.');return}
    if(password!==confirmation){setError('Passwords do not match.');return}
    setBusy(true);setError('')
    const {error}=await supabase.auth.updateUser({password})
    setBusy(false)
    if(error){setError(error.message);return}
    const {data:{user},error:userError}=await supabase.auth.getUser()
    if(userError||!user){setError(userError?.message||'Could not verify the administrator account.');return}
    const {data:administrator,error:accessError}=await supabase.from('admin_users').select('user_id').eq('user_id',user.id).maybeSingle()
    if(accessError){setError(`Unable to verify administrator access: ${accessError.message}`);return}
    setRecovering(false);setPasswordUpdated(true);setRecoveryAuthorized(Boolean(administrator))
    setNotice(administrator?'Password updated successfully. You can now continue to the admin dashboard.':'Password updated, but this account is not authorized to manage the site.')
  }

  const backToLogin=()=>{setRecovering(false);setRecoveryStep('email');setError('');setNotice('');onRecoveryComplete()}

  return <div className="modal-backdrop login-backdrop" role="presentation"><div className="modal login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
    <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X/></button>
    <div className="login-icon"><ShieldCheck size={26}/></div>
    <span className="login-kicker">MSWDO CARMEN · ADMINISTRATION</span>
    <h2 id="login-title">{recovering?(recoveryStep==='password'?'Set a new password':'Recover administrator access'):'Welcome back'}</h2>

    {!recovering&&!passwordUpdated&&<><p className="login-description">Sign in to manage services, announcements, and public information.</p><form onSubmit={submit}>
      <label>Email address<input name="email" type="email" required autoComplete="email"/></label>
      <label>Password<div className="password-field"><input name="password" type={passwordVisible?'text':'password'} required autoComplete="current-password"/><button type="button" className="password-toggle" onClick={()=>setPasswordVisible(v=>!v)} aria-label={passwordVisible?'Hide password':'Show password'}>{passwordVisible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
      {error&&<small role="status" className="error">{error}</small>}
      <button className="primary full" type="submit" disabled={busy}>{busy?'Signing in...':'Sign in'}</button>
    </form><button type="button" className="forgot-button" onClick={()=>{setRecovering(true);setError('');setNotice('')}}>Forgot password?</button></>}

    {recovering&&recoveryStep==='email'&&<><p className="login-description">Enter the email address linked to your administrator account.</p><form onSubmit={sendRecoveryLink}>
      <label>Account email<input name="email" type="email" required autoComplete="email"/></label>
      {error&&<small role="status" className="error">{error}</small>}{notice&&<small role="status" className="success">{notice}</small>}<button className="primary full" type="submit" disabled={busy}>{busy?'Sending link...':'Send reset link'}</button>
    </form><button type="button" className="forgot-button" onClick={backToLogin}>Back to login</button></>}

    {recovering&&recoveryStep==='password'&&<><p className="login-description">Create a new password with at least eight characters.</p><form onSubmit={resetPassword}>
      <label>New password<input name="password" type="password" minLength={8} required autoComplete="new-password"/></label>
      <label>Confirm password<input name="confirmation" type="password" minLength={8} required autoComplete="new-password"/></label>
      {error&&<small role="status" className="error">{error}</small>}<button className="primary full" type="submit" disabled={busy}>{busy?'Updating...':'Update password'}</button>
    </form><button type="button" className="forgot-button" onClick={backToLogin}>Back to login</button></>}
    {passwordUpdated&&<><p className="login-description" role="status">{notice}</p><button type="button" className="primary full" onClick={recoveryAuthorized?onSuccess:onClose}>{recoveryAuthorized?'Continue to admin dashboard':'Close'}</button></>}
  </div></div>
}

function Admin({store,setStore,syncStatus,logout}:{store:Store;setStore:(s:Store)=>void;syncStatus:'Local'|'Syncing'|'Published'|'Offline';logout:()=>void}){
  const [tab,setTab]=useState<'home'|'services'|'announcements'|'about'|'security'>('home')
  const [createKind,setCreateKind]=useState<'services'|'announcements'|null>(null)
  const update=(patch:Partial<Store>)=>setStore({...store,...patch})
  const remove=(kind:'services'|'announcements',id:string)=>{if(confirm('Delete this item?'))update({[kind]:store[kind].filter(i=>i.id!==id)})}

  return <>
    <section className="admin admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand"><div className="admin-brand-mark"><img src="/carmen-lgu-logo.png" alt=""/></div><div><strong>MSWDO</strong><span>Carmen, Cebu</span></div></div>
        <span className="admin-nav-label">WORKSPACE</span>
        <nav className="admin-nav" aria-label="Admin navigation">
          <button type="button" className={tab==='home'?'active':''} aria-current={tab==='home'?'page':undefined} onClick={()=>setTab('home')}><House size={18}/><span>Homepage</span></button>
          <button type="button" className={tab==='services'?'active':''} aria-current={tab==='services'?'page':undefined} onClick={()=>setTab('services')}><BriefcaseBusiness size={18}/><span>Services</span></button>
          <button type="button" className={tab==='announcements'?'active':''} aria-current={tab==='announcements'?'page':undefined} onClick={()=>setTab('announcements')}><Megaphone size={18}/><span>Announcement</span></button>
          <button type="button" className={tab==='about'?'active':''} aria-current={tab==='about'?'page':undefined} onClick={()=>setTab('about')}><Info size={18}/><span>About</span></button>
          <button type="button" className={tab==='security'?'active':''} aria-current={tab==='security'?'page':undefined} onClick={()=>setTab('security')}><LockKeyhole size={18}/><span>Security</span></button>
        </nav>
        <div className="admin-sidebar-footer"><div className="admin-user"><span className="admin-user-avatar">A</span><span><strong>Administrator</strong><small>MSWDO Carmen</small></span></div><button type="button" className="logout" onClick={logout}><LogOut size={17}/><span>Log out</span></button></div>
      </aside>
      <div className="admin-content admin-main">
        <div className="admin-workspace-heading"><div><span className="admin-kicker">MSWDO CONTENT MANAGEMENT</span><h1>{tab==='security'?'Account Security':tab==='about'?'Edit About MSWDO':`Manage ${tab==='home'?'Homepage':tab==='announcements'?'Announcement':'Services'}`}</h1><p>{tab==='home'?'Keep the public homepage current and welcoming.':tab==='services'?'Create, publish, and remove public services.':tab==='announcements'?'Create and manage public announcements.':tab==='about'?'Update the public About page and see your changes in the preview.':'Manage your administrator account password.'}</p></div><span className="sync-status">{syncStatus}</span></div>
        {tab==='home'&&<div className="form-grid"><label>Homepage headline<span>Choose the main message visitors see first.</span><textarea value={store.hero} onChange={e=>update({hero:e.target.value})}/></label><label>Homepage introduction<span>Give visitors a brief introduction to the office.</span><textarea value={store.intro} onChange={e=>update({intro:e.target.value})}/></label></div>}
        {tab==='about'&&<div className="about-editor">
          <section className="editor-card" aria-labelledby="about-editor-title">
            <div className="editor-card-heading"><div><span>PUBLIC PAGE CONTENT</span><h2 id="about-editor-title">About MSWDO</h2></div><span className="draft-badge"><span/>Live preview</span></div>
            <p className="about-editor-intro">Edit the information visitors see on the About page. Your preview updates as you type.</p>
            <label className="about-content-field"><span className="about-field-heading"><span>About the office</span><small>{store.about.length} characters</small></span><textarea value={store.about} onChange={e=>update({about:e.target.value})} placeholder="Describe the office, its mission, and the services it provides..."/></label>
            <label className="about-content-field"><span className="about-field-heading"><span>Our commitment</span><small>{String(store.commitment||'').length} characters</small></span><textarea value={store.commitment||''} onChange={e=>update({commitment:e.target.value})} placeholder="Share the values and commitments that guide your work..."/></label>
            <div className="editor-footer"><span><Eye size={16}/> Preview reflects your latest edits</span><button type="button" className="primary" onClick={()=>window.location.hash='about'}><ExternalLink size={16}/>Preview public page</button></div>
          </section>
          <aside className="about-preview" aria-labelledby="about-preview-title">
            <div className="preview-header"><span className="about-preview-icon"><ShieldCheck size={20}/></span><div><small>PUBLIC PAGE PREVIEW</small><strong id="about-preview-title">MSWDO Carmen</strong></div><span className="about-preview-live">Live</span></div>
            <section className="about-preview-section"><span className="about-preview-label">WHO WE ARE</span><h3>About MSWDO</h3><p>{store.about||'Your About MSWDO description will appear here as you type.'}</p></section>
            <div className="about-preview-divider"/>
            <section className="about-preview-section"><span className="about-preview-label">OUR VALUES</span><h3>Our Commitment</h3><p>{store.commitment||'Your commitment statement will appear here as you type.'}</p></section>
            <div className="about-preview-footer"><Eye size={15}/><span>Updates instantly while you edit</span></div>
          </aside>
        </div>}
        {(tab==='services'||tab==='announcements')&&<>
          <button className="primary" onClick={()=>setCreateKind(tab)}>+ Create {tab==='services'?'Service':'Announcement'}</button>
          <div className="admin-list">{store[tab].map(i=><article key={i.id}><div><h3>{i.title}</h3><p>{i.summary}</p><span className="sector">{i.sector}</span></div><button onClick={()=>remove(tab,i.id)} className="delete">Delete</button></article>)}</div>
        </>}
        {tab==='security'&&<div className="security-settings"><section><div className="security-card-heading"><span>ACCOUNT SECURITY</span><h2>Change Administrator Password</h2><p>Enter the current password, then set and confirm a new secure password.</p></div><ProfilePassword/></section></div>}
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
  const [busy,setBusy]=useState(false)
  const submit=async(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault()
    if(!supabase){setMessage('Supabase is not configured.');return}
    const form=e.currentTarget
    const f=new FormData(form)
    const password=String(f.get('password')||'')
    const confirm=String(f.get('confirm')||'')
    const current=String(f.get('current')||'')
    if(password.length<8){setMessage('Password must be at least 8 characters.');return}
    if(password!==confirm){setMessage('Passwords do not match.');return}
    setBusy(true);setMessage('')
    const {data,error:userError}=await supabase.auth.getUser()
    if(userError||!data.user?.email){setBusy(false);setMessage(userError?.message||'Could not verify the administrator account.');return}
    const {error:verifyError}=await supabase.auth.signInWithPassword({email:data.user.email,password:current})
    if(verifyError){setBusy(false);setMessage(verifyError.message==='Invalid login credentials'?'Current password is incorrect.':verifyError.message);return}
    const {error}=await supabase.auth.updateUser({password})
    setBusy(false)
    if(error){setMessage(error.message);return}
    form.reset();setMessage('Password updated successfully.')
  }
  return <form className="password-update-form" onSubmit={submit}><label>Current password<input name="current" type="password" required autoComplete="current-password"/></label><label>New password<div className="password-field"><input name="password" type={visible?'text':'password'} minLength={8} required autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label><label>Confirm password<div className="password-field"><input name="confirm" type={visible?'text':'password'} minLength={8} required autoComplete="new-password"/><button type="button" className="password-toggle" onClick={()=>setVisible(v=>!v)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{message&&<small role="status" className={message.includes('successfully')?'success':'error'}>{message}</small>}<button className="primary" type="submit" disabled={busy}>{busy?'Updating...':'Update Password'}</button></form>
}
