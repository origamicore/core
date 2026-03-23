import ModelService from "../decorators/modelService";
import ExtrnalService from "../models/extrnalService";
import MessageModel from "../models/messageModel";
import PackageIndex from "../models/packageIndex";
import RouteResponse from "../models/routeResponse";
import { routeDispatcher } from "./routeDispatcher";
import { routeInstanceBinder } from "./routeInstanceBinder";
import { routeRegistry } from "./routeRegistry";
import { routeTransportBridge } from "./routeTransportBridge";

export default class Router
{
  static getModel(name:string)
  {
    return ModelService.getModel(name);
  }

  static getDomains()
  {
    return routeRegistry.getDomains();
  }

  static getExternalServices(domain:string)
  {
    return routeRegistry.getExternalServices(domain);
  }

  static getRouteData(domain:string , service:string): ExtrnalService|ExtrnalService[]
  {
    return routeRegistry.getRouteData(domain,service);
  }

  static addExternalRoute(domain:string , service:string , data:ExtrnalService)
  {
    routeRegistry.addExternalRoute(domain,service,data);
  }

  static addInternalRoute(domain:string , service:string , data:any)
  {
    routeRegistry.addInternalRoute(domain,service,data);
  }

  static async setMQSender(mqAddress:string,index:PackageIndex)
  {
    return await routeTransportBridge.setMQSender(mqAddress,index);
  }

  static async setMQReciver(mqAddress:string,index:PackageIndex,maxProcess:number)
  {
    return await routeTransportBridge.setMQReciver(mqAddress,index,maxProcess);
  }

  static setInstance(index:PackageIndex)
  {
    return routeInstanceBinder.bind(index);
  }

  static async runInternal(domain:string ,service:string ,message:MessageModel,event?:(RouteResponse)=>void,eventKey?:any ):Promise<RouteResponse>
  {
    return await routeDispatcher.runInternal(domain,service,message,event,eventKey);
  }

  static async runExternal(domain:string ,service:string ,message:MessageModel,route:string,httpMethod:string ,event?:(data:RouteResponse,reject?:boolean)=>void,eventKey?:any  ):Promise<RouteResponse>
  {
    return await routeDispatcher.runExternal(domain,service,message,route,httpMethod,event,eventKey);
  }
}
