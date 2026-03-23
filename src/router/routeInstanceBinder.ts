import ExternalService from "../models/externalService";
import InternalService from "../models/internalService";
import PackageIndex from "../models/packageIndex";
import { routeRegistry } from "./routeRegistry";

export default class RouteInstanceBinder
{
    bind(index:PackageIndex)
    {
        let service=routeRegistry.getRouteService(index.name);
        if(!service)return null;

        service.services.forEach((value:InternalService)=>{
            value.function=index[value.functionName];
            value.parent=index;
        });

        service.externalServices.forEach((value:ExternalService|ExternalService[])=>{
            if(Array.isArray(value))
            {
                value.forEach((srv:ExternalService)=>{
                    srv.function=index[srv.functionName];
                    srv.parent=index;
                });
                return;
            }

            if(index[value.functionName])
            {
                value.function=index[value.functionName];
                value.parent=index;
            }
        });

        return service;
    }
}

export const routeInstanceBinder=new RouteInstanceBinder();
