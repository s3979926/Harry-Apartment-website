'use client';
import { useState } from 'react';
import styles from './contact-form.module.css';

export function ContactForm({property,properties,propertiesUnavailable=false}:{property?:string;properties:{name:string;slug:string}[];propertiesUnavailable?:boolean}) {
  const [notice,setNotice]=useState(false);
  const [callingCode,setCallingCode]=useState('+84');
  const [otherCode,setOtherCode]=useState('+');
  return <form className="form" onSubmit={e=>{e.preventDefault();setNotice(true)}}>
    <label>Name<input required name="name" autoComplete="name"/></label>
    <label>Email<input required type="email" name="email" autoComplete="email"/></label>
    <fieldset className={styles.phone}><legend>Phone (optional)</legend><div className={styles.phoneFields}>
      <label className={styles.code}><span>Country code</span><select name="callingCode" value={callingCode} onChange={e=>setCallingCode(e.target.value)} autoComplete="tel-country-code">
        <option value="+84">Vietnam +84</option><option value="+61">Australia +61</option><option value="+1">US / Canada +1</option><option value="+44">UK +44</option><option value="+65">Singapore +65</option><option value="+82">South Korea +82</option><option value="+81">Japan +81</option><option value="+86">China +86</option><option value="+852">Hong Kong +852</option><option value="+886">Taiwan +886</option><option value="+60">Malaysia +60</option><option value="+66">Thailand +66</option><option value="+33">France +33</option><option value="+49">Germany +49</option><option value="other">Other</option>
      </select></label>
      {callingCode==='other' && <label className={styles.custom}><span>Calling code</span><input name="otherCallingCode" type="tel" inputMode="numeric" value={otherCode} onChange={e=>setOtherCode('+'+e.target.value.replace(/\D/g,'').slice(0,4))} pattern="\+([0-9]{1,4})?" title="Enter the country calling code" autoComplete="tel-country-code"/></label>}
      <label className={styles.number}><span>Phone number</span><input type="tel" name="phone" autoComplete="tel-national" placeholder="Phone number"/></label>
    </div></fieldset>
    <label>Property of interest (optional)<select name="property" defaultValue={properties.find(item=>item.slug===property || item.name===property)?.slug ?? ''} disabled={propertiesUnavailable}><option value="">{propertiesUnavailable ? 'Properties temporarily unavailable' : properties.length ? 'Select a property' : 'No properties available'}</option>{properties.map(item=><option key={item.slug} value={item.slug}>{item.name}</option>)}</select></label>
    {propertiesUnavailable && <p role="status">We couldn’t load the property list. Please contact us directly.</p>}
    <label>Message<textarea required name="message"/></label>
    <button className="button" type="submit">Review enquiry →</button>
    {notice&&<p className="notice" role="status">Demo only: your enquiry has not been sent. Email delivery is not connected yet.</p>}
  </form>;
}
