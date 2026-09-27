import crypto from 'node:crypto';

export class CameraModule {
  constructor({sendCommand,cameraFrames,devices,streams}) {
    this.sendCommand=sendCommand;
    this.cameraFrames=cameraFrames;
    this.devices=devices;
    this.streams=streams;
  }

  info(deviceId){
    const f=this.cameraFrames.get(deviceId);
    const d=this.devices.get(deviceId);
    const active=d?.cameraWebRtcActive===true || (!!f&&(Date.now()-f.receivedAt<3000));
    return {
      module:'camera',
      enabled:true,
      connected:this.streams.has(deviceId),
      permissionGranted:this.devices.get(deviceId)?.cameraPermissionGranted===true,
      permissionCheckedAt:this.devices.get(deviceId)?.lastCameraPermissionCheckAt||0,
      active,
      lastFrameAt:f?.receivedAt||0,
      lastError:this.devices.get(deviceId)?.cameraError||'',
      lastErrorAt:this.devices.get(deviceId)?.cameraErrorAt||0,
      width:f?.width||0,
      height:f?.height||0
    };
  }

  requestPrepare(deviceId,facing="back"){
    if(!this.devices.has(deviceId)) return {ok:false,error:'device_not_found'};
    const safeFacing=facing==="front"?"front":"back";
    const commandId=this.sendCommand(deviceId,'CAMERA_REQUEST_PREPARE',{requestedAt:Date.now(),facing:safeFacing});
    if(!commandId) return {ok:false,error:'device_not_connected'};
    const managed=this.devices.get(deviceId)?.metadata?.deviceOwner===true;
    return {ok:true,commandId,requires_user_confirmation:!managed};
  }

  requestStart(deviceId,facing="back"){
    return this.requestPrepare(deviceId,facing);
  }

  requestStop(deviceId){
    if(!this.devices.has(deviceId)) return {ok:false,error:'device_not_found'};
    const commandId=this.sendCommand(deviceId,'CAMERA_REQUEST_STOP',{requestedAt:Date.now()});
    if(!commandId) return {ok:false,error:'device_not_connected'};
    return {ok:true,commandId};
  }

  snapshot(deviceId){
    const f=this.cameraFrames.get(deviceId);
    if(!f) return {ok:false,error:'no_frame'};
    return {ok:true,jpeg:f.jpeg,width:f.width,height:f.height,unixMs:f.unixMs};
  }
}

export function cameraCommandType(type){
  return ['CAMERA_REQUEST_PREPARE','CAMERA_REQUEST_START','CAMERA_REQUEST_STOP','CAMERA_SNAPSHOT','CAMERA_STATUS'].includes(type);
}
export function cameraCommandPayload(type,payload={}) {
  return {module:'camera',type,payload};
}
