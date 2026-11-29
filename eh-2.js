/* v18 Nate Bloom intro with the Petals sound. Phones only play sound after a tap, so: if the browser lets the sound play right
   away, the intro runs at once; otherwise it waits on "Tap to start" and that tap starts picture and sound together.
   A tap while it runs skips it. Plays every time the game is opened, never on "Play again". */
(()=>{const el=document.getElementById('nbIntro');if(!el)return;
  let q;try{q=new URLSearchParams(location.search)}catch(e){q=new Map()}
  const gone=()=>{try{el.remove()}catch(e){}};
  if(q.get('bench')==='1'||q.get('intro')==='off'){gone();return}
  const snd=new Audio();snd.preload='auto';snd.volume=.85;snd.src='eh-917538f9d135.mp3';
  let run=false,left=false;
  const start=()=>{if(run)return;run=true;el.classList.remove('wait');setTimeout(()=>{if(!left){left=true;gone()}},9000)};
  const skip=()=>{if(left)return;left=true;try{snd.pause()}catch(e){}el.classList.add('skip');setTimeout(gone,500)};
  el.addEventListener('animationend',e=>{if(e.target===el&&e.animationName==='nbOut'&&!left){left=true;gone()}});
  const tap=e=>{if(!document.body.contains(el)||left)return;e.stopPropagation();
    if(!run){try{snd.currentTime=0;const p=snd.play();if(p&&p.catch)p.catch(()=>{})}catch(err){}start()}else skip()};
  el.addEventListener('pointerdown',tap);addEventListener('keydown',tap);
  try{const p=snd.play();if(p&&p.then)p.then(()=>{if(!run){snd.currentTime=0;start()}}).catch(()=>{})}catch(e){}   // allowed straight away (most computers)
})();

// Violin and cello samples from tonejs-instruments (nbrosowsky), CC-BY 3.0
window.SAMPLES={"violin": {"A3": "eh-266b05cb025d.mp3", "A4": "eh-1b615abc3349.mp3", "A5": "eh-0cbe7115ed71.mp3", "C4": "eh-7cf40fb16aad.mp3", "C5": "eh-73cc8ac4e0e3.mp3", "C6": "eh-b43b77edfd1a.mp3", "E4": "eh-ff58caa9b857.mp3", "E5": "eh-a9a6ce57330a.mp3", "G4": "eh-2c5c3d128b1d.mp3", "G5": "eh-a8e23101add4.mp3"}, "cello": {"C2": "eh-50250e5ca8f4.mp3", "C3": "eh-8f9bec751644.mp3", "C4": "eh-f351f790c06b.mp3", "E2": "eh-2bb24184d22f.mp3", "E3": "eh-bd5b70afa47b.mp3", "E4": "eh-796885bea703.mp3", "G2": "eh-a9eef6d8ce3f.mp3", "G3": "eh-37bf2decc9a2.mp3"}};
