import json,urllib.request,os,sys
K=open(os.path.expanduser('~/.rp/key')).read().strip()
def gql(q,v=None):
    r=urllib.request.Request('https://api.runpod.io/graphql',data=json.dumps({'query':q,'variables':v or {}}).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+K,'User-Agent':'bepa'})
    return json.load(urllib.request.urlopen(r,timeout=60))
if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='bal': print(gql('{ myself { clientBalance currentSpendPerHr pods { id desiredStatus runtime { uptimeInSeconds } } } }'))
    if cmd=='create':
        q='''mutation($i: PodFindAndDeployOnDemandInput){ podFindAndDeployOnDemand(input:$i){ id imageName machineId costPerHr } }'''
        env=[{'key':'download_I2V_2_2_14B_fp16_models_57gb','value':'true'},{'key':'WAN_22','value':'true'}]
        i={'cloudType':'ALL','gpuCount':1,'gpuTypeId':'NVIDIA A40','name':'bepa-m1','imageName':'boobkake22/comfyui-yaw:v0.52.5','containerDiskInGb':300,'volumeInGb':0,'ports':'8188/http,8787/http,8888/http','env':env}
        print(gql(q,{'i':i}))
    if cmd=='stop': print(gql('mutation($i: PodStopInput!){ podStop(input:$i){ id desiredStatus } }',{'i':{'podId':sys.argv[2]}}))
    if cmd=='term': print(gql('mutation($i: PodTerminateInput!){ podTerminate(input:$i) }',{'i':{'podId':sys.argv[2]}}))
