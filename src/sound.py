# all sound is synthesized here; no samples
import numpy as np, wave
SR=48000;D=20;N=SR*D;rng=np.random.default_rng(7)
mix=np.zeros((N,2));wet=np.zeros((N,2))
def add(t,s,v=1,pan=0,rv=0.):
    i=int(t*SR);s=s[:max(0,N-i)];st=np.stack([s*np.cos((pan+1)*np.pi/4),s*np.sin((pan+1)*np.pi/4)],1)*v*1.2
    mix[i:i+len(s)]+=st
    if rv: wet[i:i+len(s)]+=st*rv
T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo,hi):  # brickwall-ish FFT band with soft edges
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(f/hi)**6)*(1-1/(1+(f/max(lo,1))**6)),len(x))
def tick(p=2600,d=.03):t=T(d);return (np.sin(2*np.pi*p*t)*.6+filt(rng.normal(size=len(t)),2500,9000)*.7)*np.exp(-t*190)
def click():return np.concatenate([tick(1900,.045),tick(2900,.04)*.6])
def thud(f=48,d=.7):t=T(d);return np.tanh(1.6*np.sin(2*np.pi*(f*t+ (f*1.7/26)*(1-np.exp(-26*t))))*np.exp(-t*5.5))
def whoosh(d,lo=300,hi=5000,pk=.7):
    t=T(d);n=rng.normal(size=len(t));u=t/d;env=np.where(u<pk,(u/pk)**2.5,np.maximum(0,(1-(u-pk)/(1-pk)))**2);a=filt(n,lo,hi*.35);b=filt(n,lo*2,hi);return (a*(1-u)+b*u)*env*.6
def bell(f,d=2.2):
    t=T(d);return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in[(1,.5,2.2),(2.01,.3,3.5),(2.99,.2,5),(5.4,.13,8),(8.2,.06,12)])
def pad(fs,d,a=.4,r=.6):
    t=T(d);env=np.minimum(1,t/a)*np.minimum(1,(d-t)/r);return sum(np.sin(2*np.pi*f*t+rng.random()*6)+.35*np.sin(2*np.pi*f*2.003*t)+.5*np.sin(2*np.pi*f*.997*t) for f in fs)/len(fs)*env*.4
A=lambda n:440*2**(n/12)
# pads: Fm9 -> Db -> Ab -> Eb
add(0,pad([A(-28),A(-16),A(-9),A(-4)],4.1),.32,rv=.5)
add(4,pad([A(-32),A(-20),A(-13),A(-4)],2.6),.34,rv=.5)
add(6.4,pad([A(-28),A(-16),A(-9),A(-1)],3.2),.34,rv=.5)
add(9.5,pad([A(-25),A(-13),A(-5),A(-1)],3.1),.36,rv=.5)
add(12.5,pad([A(-32),A(-20),A(-8),A(-4)],1.6),.36,rv=.5)
add(14,pad([A(-28),A(-16),A(-9),A(3)],3.1),.36,rv=.5)
add(17,pad([A(-25),A(-13),A(-5),A(3),A(7)],3,.05,1.8),.5,rv=.6)
# glass
for t,f,v in[(.05,A(15),.16),(.3,A(22),.1),(11.05,A(15),.14),(11.5,A(19),.12),(12.0,A(22),.12),(14.0,A(27),.15),(17.0,A(15),.16),(17.4,A(19),.13),(17.8,A(27),.14)]:add(t,bell(f),v,rng.uniform(-.5,.5),.9)
# drafting
for t in(1.02,1.62,2.22,2.75,3.32):add(t,click(),.34,-.1,.15)
for t in np.arange(1.1,1.42,.045):add(t,tick(3400),.07,.2)
for t in np.arange(1.66,2.08,.04):add(t,tick(2400+900*(t-1.66)),.08,-.3)
for t in np.arange(3.35,3.7,.045):add(t,tick(3000),.06,.3)
add(2.22,whoosh(.55,900,7000,.5),.1,-.2);add(2.72,whoosh(.45,300,3000,.3),.16);add(3.35,whoosh(.65,200,7000,.97),.4)
# letters: one step of a rising scale each
sc=[-9,-7,-4,-2,0,3,5,8,10,12]
for n in range(10):
    t=6.5+n*.285;add(t,click(),.24,-.4+.08*n,.1);add(t+.28,bell(A(sc[n]),.9),.09,-.4+.08*n,.7)
    for k in range(5):add(t+.05*k,tick(3600+80*k),.045,.3-.06*n)
add(9.0,whoosh(.5,200,6000,.97),.3)
# hits on the cuts
for t,v in[(4,.85),(5,.55),(5.5,.6),(6,.4),(9.5,.8),(10,.35),(10.5,.55),(11,.8),(12.5,.7),(14,.8),(14.5,.6),(15,.6),(15.5,.5),(16.5,.7),(17,.95)]:add(t,thud(),v*.62);add(t,filt(rng.normal(size=4000),1500,9000)*np.exp(-T(4000/SR)*60),v*.13,rv=.4)
for t in np.arange(4.25,17,.5):
    if not 6<t<9.5:add(t,filt(rng.normal(size=2600),6000,15000)*np.exp(-T(2600/SR)*110),.09,.25)
add(4.05,whoosh(.85,250,4500,.5),.22,.3,.3);add(11,whoosh(1.5,150,2600,.5),.32,0,.4);add(12.5,whoosh(.5,200,3000,.35),.24);add(13.55,whoosh(.45,200,7000,.97),.36)
# price climbing
for i in range(20):add(12.78+i*.042,tick(1500+90*i,.03),.09,-.3+.03*i)
add(13.62,click(),.4,0,.3);add(13.64,bell(A(15),1),.12,0,.6)
t=T(.42);add(15.5,np.sin(2*np.pi*(260*t+900*t**2))*np.minimum(1,t/.05)*np.minimum(1,(.42-t)/.05),.08,0,.4)
add(16.08,whoosh(.35,300,6000,.6),.26);add(16.4,click(),.2);add(16.55,whoosh(.45,200,7500,.97),.35)
add(18.0,whoosh(.5,300,4000,.6),.18);add(18.45,bell(A(8),1.6),.1,0,.9)
# reverb
ir=np.stack([rng.normal(size=int(1.9*SR))*np.exp(-T(1.9)*3.4) for _ in 'LR'],1);n2=2**int(np.ceil(np.log2(N+len(ir))))
for c in 0,1:
    h=filt(ir[:,c],250,6500);h/=np.sqrt((h**2).sum());mix[:,c]+=.55*np.fft.irfft(np.fft.rfft(wet[:,c],n2)*np.fft.rfft(h,n2),n2)[:N]
mix[-int(.35*SR):]*=np.linspace(1,0,int(.35*SR))[:,None]
mix=np.tanh(mix*1.5);mix*=.89/np.abs(mix).max()
w=wave.open('sound.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
