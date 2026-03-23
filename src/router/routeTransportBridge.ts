import ModuleInstance from "../models/moduleInstance";
import RouteResponse from "../models/routeResponse";
import { RouteType } from "./routeRuntime";
import { routeRegistry } from "./routeRegistry";

export default class RouteTransportBridge
{
    async setMQSender(mqAddress:string,index:ModuleInstance)
    {
        let service=routeRegistry.getRouteRuntime(index.name);
        if(!service)return null;
        await service.setupMQSender(mqAddress,index);
        return service;
    }

    async setMQReceiver(mqAddress:string,index:ModuleInstance,maxProcess:number)
    {
        let service=routeRegistry.getRouteRuntime(index.name);
        if(!service)return null;
        await service.setupMQReceiver(mqAddress,index,maxProcess);
        return service;
    }

    async setMQReciver(mqAddress:string,index:ModuleInstance,maxProcess:number)
    {
        return await this.setMQReceiver(mqAddress,index,maxProcess);
    }

    isMQSender(domain:string)
    {
        let service=routeRegistry.getRouteRuntime(domain);
        return service?.type==RouteType.MQSender;
    }

    async sendInternal(domain:string,service:string,message:any)
    {
        let routeRuntime=routeRegistry.getRouteRuntime(domain);
        return await routeRuntime.sendMessage(true,domain,service,message);
    }

    async sendExternal(domain:string,service:string,message:any,route:string,method:string):Promise<RouteResponse>
    {
        let routeRuntime=routeRegistry.getRouteRuntime(domain);
        return await routeRuntime.sendMessage(false,domain,service,message,route,method);
    }
}

export const routeTransportBridge=new RouteTransportBridge();

