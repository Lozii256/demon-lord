"""Render the three original looping scores. Python + NumPy, SciPy and ffmpeg.
All parts, including the percussion, are synthesized here without sample libraries.
"""
import os, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
os.chdir(Path(__file__).parent)
S=32000
tau=np.pi*2
rng=np.random.default_rng(87)
def noise(n,lo,hi):
    x=sosfilt(butter(2,[lo,hi],fs=S,btype='band',output='sos'),rng.normal(size=n))
    return x/x.std()
def voice(kind,key,duration):
    t=np.arange(round(S*duration))/S
    p=t*440*2**((key-69)/12)
    if kind in ('kick','drum'):
        f=48 if kind=='kick' else 93
        y=np.sin(tau*(t*f+2.7*(1-np.exp(-55*t))))+.36*np.sin(tau*t*1.56*f)+noise(len(t),160,3000)*.29*np.exp(-26*t)
        y*=np.exp(-10*t)
    elif kind in ('snare','hat','crash'):
        y=noise(len(t),2700 if kind!='snare' else 950,13800)
        if kind=='snare':y+=np.sin(tau*182*t)
        y*=np.exp(-{'snare':18,'hat':38,'crash':3}[kind]*t)
    elif kind=='harp':
        y=sum(a*np.sin(tau*p*r)*np.exp(-t*r*2) for a,r in [(1,1),(.44,2.001),(.3,3.008),(.27,4.006),(.14,6.02)])
        y+=.08*noise(len(t),1200,6500)*np.exp(-65*t)
    elif kind=='chime':
        y=sum(a*np.sin(tau*p*r)*np.exp(-t*r*1.2) for a,r in [(1,1),(.39,2.006),(.28,3.95),(.14,5.22)])
    elif kind=='bass':
        y=(np.sin(tau*p)+.37*np.sin(tau*p*2)+.21*np.sin(tau*p*3))*np.exp(-1.4*t)
    elif kind=='flute':
        v=tau*p+.23*np.sin(tau*5.4*t)*np.minimum(1,t*4)
        y=np.sin(v)+.24*np.sin(2*v)+.06*np.sin(3*v)+.035*noise(len(t),800,2300)
    elif kind in ('horn','strings','cello','pluck'):
        horn=kind=='horn'
        y=np.zeros_like(t)
        for detune in (-.003,0,.003):
            v=tau*p*(1+detune)+rng.random()*tau+.13*np.sin(tau*5*t)
            for i,a in enumerate([.7,1,.65,.34,.27,.13,.1] if horn else [1,.6,.42,.33,.2,.15,.11,.1,.08],1):
                y+=a*np.sin(i*v)/2.4
        if kind in ('cello','pluck'):y*=np.exp(-t*4.6)
    attack={'strings':.18,'horn':.064,'flute':.044,'crash':.035,'cello':.022}.get(kind,.004)
    release=min(duration*.32,{'strings':.29,'flute':.12,'horn':.16}.get(kind,.064))
    return y*np.minimum(t/attack,1)*np.minimum((duration-t)/release,1)
# D minor. Chord roots, inner voices, lead phrases in eighth notes.
chords={'d':[38,50,53,57,64],'b':[34,50,53,58,62],'f':[41,48,53,57,60],
 'c':[36,48,52,55,62],'g':[31,50,55,58,65],'a':[33,49,52,57,64],
 'e':[39,51,55,58,63],'x':[33,48,52,57,64]}
themes=[
[[69,0,74,77,0,76,74,-1],[70,0,69,65,0,0,62,65],[69,0,72,0,77,0,76,74],[72,0,0,0,-1,67,69,70],
 [74,0,70,67,0,69,70,74],[76,0,73,0,69,0,-1,73],[74,0,69,0,65,0,62,64],[67,0,0,-1,64,0,67,-1],
 [65,0,69,70,0,74,77,0],[79,0,0,76,0,72,74,76],[81,0,77,74,0,69,72,74],[77,0,76,0,72,0,69,0],
 [70,0,74,0,79,0,77,74],[76,0,73,69,0,0,67,65],[64,65,69,0,74,0,77,76],[73,0,0,0,-1,69,73,-1]],
[[62,62,0,69,-1,65,67,69],[70,0,0,69,65,0,62,-1],[60,60,0,65,0,69,72,0],[67,0,64,0,60,-1,67,69],
 [70,0,67,62,0,0,74,72],[69,0,65,0,62,0,57,62],[64,67,0,72,0,76,74,72],[73,0,0,69,0,0,-1,-1],
 [74,74,0,77,0,81,0,-1],[79,0,76,72,0,67,0,-1],[77,0,74,70,0,65,69,70],[72,0,69,65,0,0,62,65],
 [67,70,74,0,79,0,77,74],[76,0,73,69,0,-1,64,67],[65,0,62,0,69,0,74,77],[76,0,73,-1,69,0,61,0]],
[[50,0,0,57,0,62,0,65],[63,0,58,0,55,0,51,-1],[50,0,57,62,0,65,69,0],[68,0,64,0,61,0,57,0],
 [58,0,0,65,0,70,0,-1],[67,0,63,0,58,0,55,0],[57,0,60,62,0,65,0,69],[73,0,0,0,69,0,64,61],
 [74,0,69,-1,74,0,77,0],[75,0,70,-1,67,0,63,0],[70,0,65,70,0,74,0,77],[79,0,75,0,70,0,67,-1],
 [77,0,74,0,69,0,65,62],[67,0,70,0,74,0,79,0],[76,0,73,0,69,0,64,0],[61,0,0,64,0,69,0,-1]]]
for scene,(name,bpm,changes) in enumerate([('haven',86,'dbfcgadcbcdfgada'),('march',124,'dbfcgdcadcbfgada'),('crown',146,'deda bedadededgaa'.replace(' ',''))]):
    beat=30/bpm
    length=round(128*beat*S)
    out=np.zeros((2,length))
    def add(inst,key,when,count,vol,pan=0):
        start=round(S*when*beat)%length
        data=voice(inst,key,beat*count)*vol
        for k in range(2):
            track=data*np.sqrt(.5+(k-.5)*pan)
            n=min(length-start,len(track))
            out[k,start:start+n]+=track[:n]
            if n<len(track):out[k,:len(track)-n]+=track[n:]
    for bar,c in enumerate(changes):
        start=bar*8
        root,*notes=chords[c]
        for i,q in enumerate(notes):
            add('strings',q+12*(i==3),start+i*.042,8.65,.068 if scene else .053,(-1)**i*.47)
        add('bass',root,start,4.4,.24)
        add('bass',root+(7 if bar%2==0 else 12),start+4,3.85,.18)
        line=themes[scene][bar]
        for i,key in enumerate(line):
            pos=start+i
            if key>0:
                n=1
                while i+n<8 and not line[i+n]:n+=1
                add(['flute','horn','horn'][scene],key,pos,n+.12,[.116,.133,.151][scene],.08)
                if scene==2 or bar>=8:add('chime',key+12,pos+.045,2.8,.04,-.22)
            if scene==0:
                add('harp',notes[[0,1,2,3,1,2,3,2][i]]+(12 if i==6 else 0),pos,3.8,.148 if i%2==0 else .119,-.34)
                if i in (0,4):add('drum',0,pos,1.35,.069)
                if i in (2,6):add('hat',0,pos,1,.03)
            else:
                add('cello',root+[12,12,19,12,24,19,12,19][i],pos,1.04,.17,-.32)
                if scene==2 or i%2:add('pluck',notes[(i+bar)%4]+12,pos+.5,.62,.099,.5)
                if i in ([0,3,4] if scene==1 else [0,1,3,4,5]):add('kick',0,pos,1.54,.35)
                if i%4==2:add('snare',0,pos,1.32,.117,-.1)
                add('hat',0,pos+.48,.55,.04,.44)
                if i==7 or (bar%4==3 and i>4):
                    add('drum',0,pos,1.55,.25,.28)
                    if i==7 and bar%4==3:add('snare',0,pos+.5,.7,.092,.14)
                if i==0 and bar%4==0:add('crash',0,pos,7,.049)
                if scene==2 and bar%2==0:add('strings',notes[0]+12,pos,1.7,.095,-.3)
    for ch in range(2):
        t=np.arange(S*2)/S
        ir=rng.normal(size=len(t))*np.exp(-3.65*t)*(t>.026)
        wet=fftconvolve(out[ch],ir/np.linalg.norm(ir))
        out[ch]+=.21*wet[:length]
        out[ch,:len(wet)-length]+=.21*wet[length:]
    mix=np.tanh(out*.95)
    mix*=.85/np.abs(mix).max()
    print(name,round(length/S,1),round(20*np.log10(np.std(mix)),2),flush=True)
    subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(S),'-ac','2','-i','-','-c:a','libvorbis','-q:a','4','-y',name+'.ogg'],input=mix.T.astype('<f4').tobytes(),check=True)
