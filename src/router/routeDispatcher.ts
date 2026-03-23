import ExternalService from "../models/externalService";
import MessageModel from "../models/messageModel";
import RouteResponse from "../models/routeResponse";
import InternalService from "../models/internalService";
import RouteErrorMessage from "./routeErrorMessage";
import { routeArgumentResolver } from "./routeArgumentResolver";
import { routeExecutor } from "./routeExecutor";
import { routeMatcher } from "./routeMatcher";
import { routeTransportBridge } from "./routeTransportBridge";

export default class RouteDispatcher
{
    async runInternal(domain:string,service:string,message:MessageModel,event?:(data:RouteResponse)=>void,eventKey?:any):Promise<RouteResponse>
    {
        let internalService=routeMatcher.getInternalService(domain,service);
        if(!(internalService instanceof InternalService))
        {
            return new RouteResponse({error:internalService});
        }

        if(routeTransportBridge.isMQSender(domain))
        {
            return await routeTransportBridge.sendInternal(domain,service,message);
        }

        let args=routeArgumentResolver.resolveInternal(internalService,message,event,eventKey);
        if(args instanceof RouteResponse)
        {
            return args;
        }

        return await routeExecutor.execute(internalService.parent,internalService.functionName,args);
    }

    async runExternal(domain:string,service:string,message:MessageModel,route:string,httpMethod:string,event?:(data:RouteResponse,reject?:boolean)=>void,eventKey?:any):Promise<RouteResponse>
    {
        let externalService=routeMatcher.getExternalService(domain,service,route,httpMethod);
        if(!(externalService instanceof ExternalService))
        {
            return new RouteResponse({error:externalService});
        }

        if(routeTransportBridge.isMQSender(domain))
        {
            return await routeTransportBridge.sendExternal(domain,service,message,route,httpMethod);
        }

        if(!routeArgumentResolver.applyRouteParams(message,externalService,route))
        {
            return new RouteResponse({error:RouteErrorMessage.serviceNotExist});
        }

        let args=routeArgumentResolver.resolveExternal(externalService,message,event,eventKey);
        if(args instanceof RouteResponse)
        {
            return args;
        }

        return await routeExecutor.execute(externalService.parent,externalService.functionName,args);
    }
}

export const routeDispatcher=new RouteDispatcher();
