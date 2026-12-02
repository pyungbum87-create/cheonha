import json,random
def wf(fa,fb,prompt,prefix,M,length=33,W=640,H=640,seed=None):
    neg="camera movement, zoom, pan, background change, background texture, scene change, extra limbs, extra arms, extra legs, extra weapons, duplicate character, moving across the screen, text, watermark, blur, deformed, melting, morphing face, lighting change, flicker"
    s=seed or random.randint(1,2**31)
    return {
 "1":{"class_type":"UNETLoader","inputs":{"unet_name":M['high'],"weight_dtype":"fp8_e4m3fn"}},
 "2":{"class_type":"UNETLoader","inputs":{"unet_name":M['low'],"weight_dtype":"fp8_e4m3fn"}},
 "3":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":M['lora'],"strength_model":1.0}},
 "4":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["2",0],"lora_name":M['lora'],"strength_model":1.0}},
 "5":{"class_type":"ModelSamplingSD3","inputs":{"model":["3",0],"shift":8.0}},
 "6":{"class_type":"ModelSamplingSD3","inputs":{"model":["4",0],"shift":8.0}},
 "7":{"class_type":"CLIPLoader","inputs":{"clip_name":M['clip'],"type":"wan"}},
 "8":{"class_type":"CLIPTextEncode","inputs":{"clip":["7",0],"text":prompt}},
 "9":{"class_type":"CLIPTextEncode","inputs":{"clip":["7",0],"text":neg}},
 "10":{"class_type":"VAELoader","inputs":{"vae_name":M['vae']}},
 "11":{"class_type":"LoadImage","inputs":{"image":fa}},
 "12":{"class_type":"LoadImage","inputs":{"image":fb}},
 "13":{"class_type":"WanFirstLastFrameToVideo","inputs":{"positive":["8",0],"negative":["9",0],"vae":["10",0],"width":W,"height":H,"length":length,"batch_size":1,"start_image":["11",0],"end_image":["12",0]}},
 "14":{"class_type":"KSamplerAdvanced","inputs":{"model":["5",0],"add_noise":"enable","noise_seed":s,"steps":6,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["13",0],"negative":["13",1],"latent_image":["13",2],"start_at_step":0,"end_at_step":3,"return_with_leftover_noise":"enable"}},
 "15":{"class_type":"KSamplerAdvanced","inputs":{"model":["6",0],"add_noise":"disable","noise_seed":s,"steps":6,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["13",0],"negative":["13",1],"latent_image":["14",0],"start_at_step":3,"end_at_step":10000,"return_with_leftover_noise":"disable"}},
 "16":{"class_type":"VAEDecode","inputs":{"samples":["15",0],"vae":["10",0]}},
 "17":{"class_type":"VHS_VideoCombine","inputs":{"images":["16",0],"frame_rate":16,"loop_count":0,"filename_prefix":prefix,"format":"video/h264-mp4","pix_fmt":"yuv420p","crf":10,"save_metadata":False,"pingpong":False,"save_output":True,"trim_to_audio":False}}}
