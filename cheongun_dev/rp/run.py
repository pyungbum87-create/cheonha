import json,sys,time,os,urllib.request,urllib.parse,uuid
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) bepa'}
op=urllib.request.build_opener(); op.addheaders=list(UA.items()); urllib.request.install_opener(op)
sys.path.insert(0,'/home/claude/rp'); from wf import wf
U='https://posx6cp26sxm5v-8188.proxy.runpod.net'
M=dict(high='wan2.2_i2v_high_noise_14B_fp16.safetensors',low='wan2.2_i2v_low_noise_14B_fp16.safetensors',lora='lightx2v_T2V_14B_cfg_step_distill_v2_lora_rank256_bf16.safetensors',clip='umt5_xxl_fp8_e4m3fn_scaled.safetensors',vae='wan_2.1_vae.safetensors')
J={j['i']:j for j in json.load(open('/home/claude/rp/jobs.json'))}
def upload(fn):
    b='----bepa'+uuid.uuid4().hex; data=open('/home/claude/rp/in/'+fn,'rb').read()
    body=(f'--{b}\r\nContent-Disposition: form-data; name="image"; filename="{fn}"\r\nContent-Type: image/png\r\n\r\n').encode()+data+(f'\r\n--{b}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{b}--\r\n').encode()
    r=urllib.request.Request(U+'/upload/image',data=body,headers={'Content-Type':'multipart/form-data; boundary='+b})
    return json.load(urllib.request.urlopen(r,timeout=120))
def submit(i,seed=None):
    j=J[i]; p=wf(j['fa'],j['fb'],j['prompt'],f'm1_{i:03d}',M,seed=seed)
    r=urllib.request.Request(U+'/prompt',data=json.dumps({'prompt':p}).encode(),headers={'Content-Type':'application/json'})
    return json.load(urllib.request.urlopen(r,timeout=60))['prompt_id']
def get(path): return json.load(urllib.request.urlopen(U+path,timeout=60))
def fetch(i,pid):
    h=get('/history/'+pid)
    if pid not in h: return None
    out=h[pid].get('outputs',{})
    for n,o in out.items():
        for g in o.get('gifs',[])+o.get('videos',[]):
            url=U+'/view?filename='+urllib.parse.quote(g['filename'])+'&type='+g.get('type','output')+'&subfolder='+urllib.parse.quote(g.get('subfolder',''))
            open(f'/home/claude/rp/out/{i:03d}.mp4','wb').write(urllib.request.urlopen(url,timeout=300).read()); return True
    st=h[pid].get('status',{})
    return 'err:'+str(st)[:300] if st.get('status_str')=='error' else None
if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='up':
        ids=[int(x) for x in sys.argv[2].split(',')] if sys.argv[2]!='all' else sorted(J)
        for i in ids:
            for f in (J[i]['fa'],J[i]['fb']): upload(f)
        print('uploaded',len(ids))
    if cmd=='sub':
        ids=[int(x) for x in sys.argv[2].split(',')] if sys.argv[2]!='all' else sorted(J)
        P=json.load(open('/home/claude/rp/pids.json')) if os.path.exists('/home/claude/rp/pids.json') else {}
        for i in ids:
            if str(i) in P: continue
            P[str(i)]=submit(i)
        json.dump(P,open('/home/claude/rp/pids.json','w')); print('submitted',len(ids))
    if cmd=='poll':
        P=json.load(open('/home/claude/rp/pids.json')); H=get('/history?max_items=400'); done=0; err=[]
        for i,pid in P.items():
            fn=f'/home/claude/rp/out/{int(i):03d}.mp4'
            if os.path.exists(fn): done+=1; continue
            h=H.get(pid)
            if not h: continue
            got=False
            for n,o in h.get('outputs',{}).items():
                for g in o.get('gifs',[])+o.get('videos',[]):
                    url=U+'/view?filename='+urllib.parse.quote(g['filename'])+'&type='+g.get('type','output')+'&subfolder='+urllib.parse.quote(g.get('subfolder',''))
                    open(fn,'wb').write(urllib.request.urlopen(url,timeout=300).read()); got=True; break
                if got: break
            if got: done+=1
            elif h.get('status',{}).get('status_str')=='error': err.append(i)
        q=get('/queue'); print('done',done,'/',len(P),'queue run',len(q['queue_running']),'pend',len(q['queue_pending']),'err',err[:5])
