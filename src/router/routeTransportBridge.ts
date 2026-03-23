import PackageIndex from "../models/packageIndex";
import RouteResponse from "../models/routeResponse";
import { RouteType } from "./routeService";
import { routeRegistry } from "./routeRegistry";

export default class RouteTransportBridge
{
    async setMQSender(mqAddress:string,index:PackageIndex)
    {
        let service=routeRegistry.getRouteService(index.name);
        if(!service)return null;
        await service.setupMQSender(mqAddress,index);
        return service;
    }

    async setMQReceiver(mqAddress:string,index:PackageIndex,maxProcess:number)
    {
        let service=routeRegistry.getRouteService(index.name);
        if(!service)return null;
        await service.setupMQReceiver(mqAddress,index,maxProcess);
        return service;
    }

    async setMQReciver(mqAddress:string,index:PackageIndex,maxProcess:number)
    {
        return await this.setMQReceiver(mqAddress,index,maxProcess);
    }

    isMQSender(domain:string)
    {
        let service=routeRegistry.getRouteService(domain);
        return service?.type==RouteType.MQSender;
    }

    async sendInternal(domain:string,service:string,message:any)
    {
        let routeService=routeRegistry.getRouteService(domain);
        return await routeService.sendMessage(true,domain,service,message);
    }

    async sendExternal(domain:string,service:string,message:any,route:string,method:string):Promise<RouteResponse>
    {
        let routeService=routeRegistry.getRouteService(domain);
        return await routeService.sendMessage(false,domain,service,message,route,method);
    }
}

export const routeTransportBridge=new RouteTransportBridge();
