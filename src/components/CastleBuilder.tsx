import { useEffect, useRef, useState } from 'react';
import './castle-construction.css';
export function CastleBuilder() {
  const host=useRef<HTMLDivElement>(null);
  const [unavailable,setUnavailable]=useState(false);
  useEffect(()=>{
    let cancelled=false;let cleanup:(()=>void)|undefined;
    import('./CastleBuilder3D').then(({mountCastleScene})=>{
      if(cancelled||!host.current)return;
      try{cleanup=mountCastleScene(host.current);}catch{setUnavailable(true);}
    }).catch(()=>{if(!cancelled)setUnavailable(true);});
    return ()=>{cancelled=true;cleanup?.();};
  },[]);
  return <div className="construction-scene" aria-hidden="true"><div className="construction-webgl" ref={host}/>{unavailable&&<div className="construction-fallback">Your next adventure is taking shape.</div>}<span className="construction-caption">Imagined with care. Built brick by brick.</span></div>;
}
