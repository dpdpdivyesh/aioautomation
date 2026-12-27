(() => {
  'use strict';
  const $ = (s,el=document) => el.querySelector(s);
  const all = (s,el=document) => Array.from(el.querySelectorAll(s));
  const inquiry=$('#inquiry');
  const query=new URLSearchParams(location.search);
  const settings=window.AIO_INQUIRIES || {};
  const configured=Boolean(settings.workerURL||settings.turnstileSiteKey);
  let commissioning=query.get('type')==='plc' && query.get('service')==='commissioning';
  const text = (key,label,hint,required=false,wide=false) => ({key,label,hint,required,wide});
  const area = (label,hint,required=true) => ({key:'message',label,hint,kind:'textarea',required,wide:true});
  const select = (key,label,options,wide=false) => ({key,label,options,kind:'select',wide});
  const count = (key,label,required=false) => ({key,label,kind:'number',hint:'e.g. 2',required});
  const machine = text('machine','Machine or process','e.g. Coating machine',true);
  const locationField = text('site_city','Plant location','City and state');
  const controller = select('controller_pref','Preferred PLC',['Siemens','Rockwell / Allen-Bradley','Mitsubishi','Delta','Other','Please advise']);
  const timeline = select('timeline','Project timing',['As soon as possible','Within 1 month','1–3 months','3–6 months','Budgeting stage']);
  const timeAndPlace = [timeline,locationField];
  const plans = {
    turnkey:[text('machine','Machine or production line','e.g. Bottle filling line',true),
      select('scope','Project type',['New production line','New machine','Existing line upgrade','Plant-wide integration','Help me define the scope']),
      locationField,timeline,area('What should the system do?','Describe the process, target output and any equipment we need to integrate.')],
    plc:[machine,controller,select('io_count','Estimated I/O count',['Under 50','50–149','150–499','500 or more','Not sure yet']),locationField,
      area('What should the system control?','Describe the sequence, operator screens or drives.')],
    scada:[text('existing_system','Current PLC or HMI','Brand or model, if known'),count('machine_count','Machines to connect'),
      select('scope','SCADA requirement',['New SCADA system','HMI to SCADA upgrade','Plant-wide monitoring','Data logging and reporting','Redundancy','Other']),locationField,
      area('What do you need to monitor?','Describe the process, reports, alarms or data you need.')],
    hardware:[text('part_number','Part number or description','Part number or item',true,true),
      count('quantity','Quantity',true),text('delivery_city','Delivery city','City or PIN code'),
      area('Additional parts or requirements','More part numbers with quantities, delivery date or acceptable alternatives.',false)],
    panels:[select('panel_type','Panel type',['PLC control panel','MCC','PCC','VFD or servo drive panel','Junction box','Other / advise me']),count('quantity','Panel quantity'),
      ...timeAndPlace,area('Panel requirements','Describe the connected loads, supply voltage and installation conditions.')],
    vision:[text('product','Product to inspect or mark','e.g. Vials, cartons or labels',true),text('line_speed','Line speed','e.g. 120 packs/min'),
      select('scope','Application',['Defect inspection','Barcode or QR reading','OCR or print verification','Industrial printing','Inspection and rejection','Other']),locationField,
      area('What should the system check or print?','Describe the code, print content, defect or rejection criteria.')],
    pharma:[machine,locationField,select('documentation','Documentation or controls needed',['21 CFR Part 11 controls','GAMP 5 documentation','IQ/OQ/PQ support','Multiple requirements','Please advise'],true),
      area('Validation or automation scope','Describe the process and requirements for audit trails, signatures or qualification.')],
    retrofit:[machine,text('current_system','Existing controls','PLC, HMI or SCADA model'),...timeAndPlace,
      area('What needs to change?','Describe the existing issue or desired upgrade and any shutdown constraints.')],
    auto:[text('operation','Process or station','e.g. Assembly or inspection',true),text('cycle_time','Target cycle time','e.g. 15 seconds per part'),
      ...timeAndPlace,area('Line requirements','Describe the parts, stations and operations to automate.')],
    support:[machine,locationField,select('status','Machine status',['Line stopped','Running with a fault','Intermittent fault','Planned service']),
      text('current_system','Affected system','PLC, HMI or drive'),
      area('What went wrong?','Include the exact alarm, error code and when the fault started. Do not include passwords.')],
    amc:[count('machine_count','Number of machines'),locationField,
      select('coverage','Support coverage',['Preventive visits','Remote support','On-site breakdown support','Combined coverage'],true),
      area('Equipment to cover','List the machines, control platforms and preferred service frequency.')],
    other:[area('How can we help?','Briefly describe your question or requirement.')]
  };
  const form = $('#inquiry-form');
  const inputs = form.elements, choose = $('#choose'), requirements = $('#requirements'), reply = $('#reply');
  const sent = $('.sent'), issue = $('#send-issue'), submit = $('#submit-inquiry');
  const dial = $('#dial'), phone = inputs.namedItem('phone');
  const codeList = [["Afghanistan","+93"],["Albania","+355"],["Algeria","+213"],["Andorra","+376"],["Angola","+244"],["Argentina","+54"],["Armenia","+374"],["Australia","+61"],["Austria","+43"],["Azerbaijan","+994"],["Bahamas","+1"],["Bahrain","+973"],["Bangladesh","+880"],["Barbados","+1"],["Belarus","+375"],["Belgium","+32"],["Belize","+501"],["Benin","+229"],["Bhutan","+975"],["Bolivia","+591"],["Bosnia and Herzegovina","+387"],["Botswana","+267"],["Brazil","+55"],["Brunei","+673"],["Bulgaria","+359"],["Burkina Faso","+226"],["Burundi","+257"],["Cambodia","+855"],["Cameroon","+237"],["Canada","+1"],["Cape Verde","+238"],["Central African Republic","+236"],["Chad","+235"],["Chile","+56"],["China","+86"],["Colombia","+57"],["Comoros","+269"],["Congo","+242"],["Costa Rica","+506"],["Croatia","+385"],["Cuba","+53"],["Cyprus","+357"],["Czech Republic","+420"],["Denmark","+45"],["Djibouti","+253"],["Dominican Republic","+1"],["Ecuador","+593"],["Egypt","+20"],["El Salvador","+503"],["Estonia","+372"],["Ethiopia","+251"],["Fiji","+679"],["Finland","+358"],["France","+33"],["Gabon","+241"],["Gambia","+220"],["Georgia","+995"],["Germany","+49"],["Ghana","+233"],["Greece","+30"],["Guatemala","+502"],["Guinea","+224"],["Guyana","+592"],["Haiti","+509"],["Honduras","+504"],["Hong Kong","+852"],["Hungary","+36"],["Iceland","+354"],["India","+91"],["Indonesia","+62"],["Iran","+98"],["Iraq","+964"],["Ireland","+353"],["Israel","+972"],["Italy","+39"],["Jamaica","+1"],["Japan","+81"],["Jordan","+962"],["Kazakhstan","+7"],["Kenya","+254"],["Kuwait","+965"],["Kyrgyzstan","+996"],["Laos","+856"],["Latvia","+371"],["Lebanon","+961"],["Lesotho","+266"],["Liberia","+231"],["Libya","+218"],["Liechtenstein","+423"],["Lithuania","+370"],["Luxembourg","+352"],["Macau","+853"],["Madagascar","+261"],["Malawi","+265"],["Malaysia","+60"],["Maldives","+960"],["Mali","+223"],["Malta","+356"],["Mauritania","+222"],["Mauritius","+230"],["Mexico","+52"],["Moldova","+373"],["Monaco","+377"],["Mongolia","+976"],["Montenegro","+382"],["Morocco","+212"],["Mozambique","+258"],["Myanmar","+95"],["Namibia","+264"],["Nepal","+977"],["Netherlands","+31"],["New Zealand","+64"],["Nicaragua","+505"],["Niger","+227"],["Nigeria","+234"],["North Macedonia","+389"],["Norway","+47"],["Oman","+968"],["Pakistan","+92"],["Panama","+507"],["Papua New Guinea","+675"],["Paraguay","+595"],["Peru","+51"],["Philippines","+63"],["Poland","+48"],["Portugal","+351"],["Qatar","+974"],["Romania","+40"],["Russia","+7"],["Rwanda","+250"],["Saudi Arabia","+966"],["Senegal","+221"],["Serbia","+381"],["Sierra Leone","+232"],["Singapore","+65"],["Slovakia","+421"],["Slovenia","+386"],["Somalia","+252"],["South Africa","+27"],["South Korea","+82"],["South Sudan","+211"],["Spain","+34"],["Sri Lanka","+94"],["Sudan","+249"],["Suriname","+597"],["Sweden","+46"],["Switzerland","+41"],["Syria","+963"],["Taiwan","+886"],["Tajikistan","+992"],["Tanzania","+255"],["Thailand","+66"],["Togo","+228"],["Trinidad and Tobago","+1"],["Tunisia","+216"],["Turkey","+90"],["Turkmenistan","+993"],["Uganda","+256"],["Ukraine","+380"],["United Arab Emirates","+971"],["United Kingdom","+44"],["United States","+1"],["Uruguay","+598"],["Uzbekistan","+998"],["Venezuela","+58"],["Vietnam","+84"],["Yemen","+967"],["Zambia","+260"],["Zimbabwe","+263"]];
  codeList.forEach(([name,code]) => {
    if (name !== 'India') dial.add(new Option(code+' '+name,code));
  });
  let topic = '', industry = '', sending = false;
  const instructions = $('#form-help').textContent;
  const tips = {
    turnkey:'Tell us about the line you want to automate. A brief outline is enough to start.',
    hardware:'Include the part number and quantity for a quotation. You can list extra parts in the last box.',
    support:'Include the alarm code if available. For a stopped production line, call +91 98984 37843.',
    plc:'Tell us what the machine needs to do and which controls you have in mind.',
    scada:'Tell us about the machines, alarms and reports you want to see in one place.',
    panels:'Tell us what the panel will control and where you plan to install it.',
    vision:'Tell us what the camera should detect or what the printer should mark on your product.',
    pharma:'Describe the machine and the records your quality team needs.',
    retrofit:'Tell us about the existing controls and the changes you need during the next shutdown.',
    auto:'Describe the production station, the parts it handles and your target cycle time.',
    amc:'List the equipment you want us to maintain and the kind of support you need.',
    other:'Describe your request and we’ll connect you with the right person.'
  };
  function createField(def) {
    const label = document.createElement('label');
    if(def.wide) label.className = 'wide';
    label.textContent = def.label + (def.required?' *':'');
    const el = document.createElement(def.kind === 'select' || def.kind === 'textarea' ? def.kind : 'input');
    el.name = def.key;
    el.required = !!def.required;
    if(def.kind === 'select'){
      el.add(new Option('Select if known',''));
      def.options.forEach(v=>el.add(new Option(v,v)));
    } else {
      el.placeholder = def.hint;
      if(def.kind === 'number'){
        el.type = 'number';
        el.min = '1';
        el.max = '9999999';
        el.inputMode = 'numeric';
      }else{
        el.maxLength = def.kind === 'textarea' ? 1000 : 160;
        if(def.kind==='textarea') el.rows = 3;
      }
    }
    label.append(el);
    return label;
  }
  function showStep(step) {
    choose.hidden = step!==0;
    $('#form-help').textContent = step===0 ? instructions : step===2 ? 'Where should we send our reply?' : commissioning ? 'Tell us which equipment needs commissioning and when it will be ready for trials.' : tips[topic];
    $('#urgent-phone').hidden = topic!=='support' || step!==1;
    $('#context').hidden = step===0;
    requirements.hidden = requirements.disabled = step!==1;
    reply.hidden = reply.disabled = step!==2;
    $('#details-step').classList.toggle('on',step===1);
    $('#contact-step').classList.toggle('on',step===2);
    issue.hidden = true;
    if(step===2) prepareVerification();
    if(!initialising) {
      const top = inquiry.getBoundingClientRect().top;
      if (top < 90 || top>innerHeight*.36) inquiry.scrollIntoView({block:'start',behavior:'instant'});
      const target = step === 0 ? $('.choices button') : step === 1 ? $('#chosen-type') : $('#contact-step');
      target.tabIndex = step === 0 ? 0 : -1;
      target.focus({preventScroll:true});
    }
  }
  function pick(key) {
    if(!Object.prototype.hasOwnProperty.call(plans,key)) return;
    if (key!==topic) requestID=null;
    const title = commissioning && key==='plc' ? 'Testing & commissioning' : $('[data-choice="'+key+'"]').textContent.trim();
    if(key!==topic){
      const plan = commissioning && key==='plc'
        ? [machine,locationField,timeline,area('What needs to be commissioned?','Include your equipment, current status and trial requirements.')]
        : plans[key];
      $('#fields').replaceChildren(...plan.map(createField));
    }
    topic = key;
    $('#chosen-type').textContent = title;
    inputs.namedItem('project_type').value = title;
    inputs.namedItem('_subject').value = 'AIO Automation inquiry — '+title;
    const sector = inputs.namedItem('industry');
    sector.value = industry;
    sector.disabled = !industry;
    $('.industry-note').hidden = !industry;
    $('.industry-note').textContent = industry;
    phone.required = topic === 'support';
    phone.setCustomValidity('');
    $('#phone-label span').textContent = phone.required ? 'Phone number *' : 'Phone number';
    showStep(1);
  }
  all('[data-choice]').forEach(b => b.addEventListener('click',()=>pick(b.dataset.choice)));
  $('#change').addEventListener('click',()=>{industry='';if(commissioning){topic='';commissioning=false;}showStep(0);});
  $('#back').addEventListener('click',()=>showStep(1));
  function validateRequired(scope) {
    for(const el of all('textarea[required],input[required]',scope)){
      if(el.type==='tel') continue;
      el.setCustomValidity(el.value && !el.value.trim()?'Please enter a value.':'');
    }
    return form.reportValidity();
  }
  function next() {
    if(validateRequired(requirements)) showStep(2);
  }
  $('#continue').addEventListener('click', next);
  requirements.addEventListener('keydown', e=>{
    if(e.key==='Enter' && e.target.tagName==='INPUT') {e.preventDefault();next();}
  });
  form.addEventListener('input',e=>{
    if (e.target.setCustomValidity) e.target.setCustomValidity('');
    phone.setCustomValidity('');
    issue.hidden = true;
    requestID = null;
  });
  dial.addEventListener('change',()=>phone.setCustomValidity(''));
  function validPhone(){
    const input = phone.value.trim();
    let digits = input.replace(/\D/g,'');
    const code = dial.value.slice(1);
    if(input.startsWith('+') && digits.startsWith(code)) digits = digits.slice(code.length);
    else if(code==='91' && digits.length===12 && digits.startsWith('91')) digits=digits.slice(2);
    if (code==='91' && digits.length===11 && digits.startsWith('0')) digits=digits.slice(1);
    const valid = /^\+?[\d ().-]+$/.test(input) && (!input.startsWith('+') || input.replace(/\D/g,'').startsWith(code)) &&
      (code==='91' ? /^[6-9]\d{9}$/.test(digits) : digits.length>=6 && digits.length+code.length<=15);
    phone.setCustomValidity(input && !valid ? (code==='91'?'Enter a 10-digit Indian mobile number or change the country code.':'Check your phone number and country code.'):'');
    if(valid) phone.value = digits;
    if(!input) phone.value = '';
    return phone.reportValidity();
  }
  function offerAlternatives() {
    const data = makePayload();
    const lines = [...data].filter(([key,val])=>!key.startsWith('_') && val)
      .map(([key,val])=>key.replaceAll('_',' ')+': '+val).join('\n');
    $('#draft-email').href = 'mailto:info@aioautomation.in?subject='+encodeURIComponent(data.get('_subject'))+'&body='+encodeURIComponent(lines);
    $('#draft-chat').href = 'https://wa.me/919898437843?text='+encodeURIComponent(lines);
    issue.hidden = false;
    issue.scrollIntoView({block:'nearest'});
  }
  function makePayload(){
    // Disabled steps are excluded by FormData. Add only the active topic's non-empty fields.
    const data = new FormData(form);
    data.delete("cf-turnstile-response");
    for (const el of requirements.elements) {
      if (el.name && el.value.trim()) data.set(el.name,el.type==='number'?String(el.valueAsNumber):el.value.trim());
    }
    if(!phone.value.trim()) data.delete('country_code');
    for (const [key,value] of [...data]) {
      if(!value.trim() && key!=='_gotcha') data.delete(key);
      else data.set(key,value.trim());
    }
    return data;
  }
  let requestID=null, token='', handle=null, loading=false, initialising=true;
  const status=$('#challenge-status'), retry=$('#verify-again');
  function verificationIssue(msg) {
    token='';
    status.hidden=false;
    status.textContent=msg;
    retry.hidden=false;
  }
  function challengeReady() {
    loading=false;
    if(handle!==null) window.turnstile.remove(handle);
    try{
      handle=window.turnstile.render('#challenge',{
        sitekey:settings.turnstileSiteKey,action:'inquiry',theme:'light',
        size:document.querySelector('#challenge').clientWidth<310?'compact':'flexible',
        'response-field':false,
        callback:value=>{token=value;status.hidden=true;retry.hidden=true;},
        'expired-callback':()=>verificationIssue('Verification has expired. Please reload it.'),
        'error-callback':()=>{verificationIssue('Verification did not load. Please retry or contact us directly.');return true;}
      });
    }catch{verificationIssue('Could not start verification. Please retry.');}
  }
  function prepareVerification(){
    if (!configured || token || loading) return;
    if (!settings.turnstileSiteKey || !/^https:\/\/[a-z0-9.-]+\/?$/i.test(settings.workerURL||'')){
      verificationIssue('Online delivery is unavailable. Email or WhatsApp your request below.');
      retry.hidden=true;
      return;
    }
    retry.hidden=true;
    status.hidden=false;
    status.textContent='Please complete the verification.';
    if(window.turnstile){challengeReady(); return;}
    loading=true;
    const script=document.createElement('script');
    script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async=true;
    script.onload=challengeReady;
    script.onerror=()=>{loading=false;verificationIssue('Verification could not load. Check your connection or use email.');};
    document.head.append(script);
  }
  retry.addEventListener('click',()=>{token='';prepareVerification();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(sending || !topic || !choose.hidden) return;
    if(!requirements.hidden){next();return;}
    if(!validPhone() || !validateRequired(reply)) return;
    const data=makePayload();
    if(configured && !token) {
      prepareVerification();
      offerAlternatives();
      return;
    }
    issue.hidden=true;
    sending=true;
    submit.disabled=$('#back').disabled=$('#change').disabled=true;
    reply.disabled=true;
    $('span',submit).textContent='Sending…';
    const signaler=new AbortController();
    const timer=setTimeout(()=>signaler.abort(),25000);
    try{
      if(configured){
        requestID ||= crypto.randomUUID();
        const fields=Object.fromEntries(data);
        delete fields._subject;
        const url=settings.workerURL.replace(/\/$/,'')+'/inquiry';
        const result=await fetch(url,{
          method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
          signal:signaler.signal,body:JSON.stringify({id:requestID,topic,fields,token})
        });
        if(!result.ok || (await result.json()).saved!==true) throw new Error('Not confirmed');
      }else{
        const result=await fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'},signal:signaler.signal});
        if(!result.ok) throw new Error('Not confirmed');
      }
      form.reset();
      form.hidden=true;
      sent.hidden=false;
      if(configured) $('p',sent).textContent='Thank you. Your request was saved for our team. Your reference is '+requestID.slice(0,8).toUpperCase()+'.';
      $('#form-help').textContent='You can also reach us by phone or email.';
      sent.scrollIntoView({block:'center'});
      $('a',sent).focus({preventScroll:true});
    }catch{
      reply.disabled=false;
      if(configured){token='';prepareVerification();}
      offerAlternatives();
    }finally{
      clearTimeout(timer);
      sending=false;
      reply.disabled=false;
      submit.disabled=$('#back').disabled=$('#change').disabled=false;
      $('span',submit).textContent='Send inquiry';
    }
  });
  if(configured) $('.privacy span').textContent='AIO Automation uses Cloudflare to process your inquiry and stores it in a private GitHub repository so our team can reply.';
  const choices=['Pharmaceuticals','Food, beverage & FMCG','Automotive','Printing & packaging','Chemical, oil & gas','Textiles & general manufacturing'];
  const topicQuery=query.get('type');
  if (choices.includes(query.get('industry'))) industry=query.get('industry');
  if(topicQuery && Object.prototype.hasOwnProperty.call(plans,topicQuery)) pick(topicQuery);
  else showStep(0);
  if(!window.AIO_INQUIRIES){
    $('#form-help').textContent='The form is unavailable. Please email our team or call +91 98984 37843.';
    inquiry.hidden=true;return;
  }
  form.hidden=false;
  initialising=false;
})();
