import ExternalService from "../models/externalService";
import InternalService from "../models/internalService";
import ModuleInstance from "../models/moduleInstance";
import { routeRegistry } from "./routeRegistry";

export default class RouteInstanceBinder
{
    bind(index:ModuleInstance)
    {
        let service=routeRegistry.getRouteRuntime(index.name);
        if(!service)return null;

        const instances=new Map<any,any>();
        const resolving=new Set<any>();
        instances.set(index.constructor,index);

        const resolveProvider=(providerType:any):any=>{
            if(!providerType)return index;
            if(instances.has(providerType))return instances.get(providerType);
            if(resolving.has(providerType))
                throw new Error(`Circular service dependency while creating ${providerType.name}.`);

            resolving.add(providerType);
            try{
                const dependencies:any[]=(Reflect as any).getMetadata?.('design:paramtypes',providerType)??[];
                const args=dependencies.map((dependency:any)=>{
                    if(!dependency || dependency===Object || dependency===Array || dependency===Function || dependency===String || dependency===Number || dependency===Boolean)
                        throw new Error(`Cannot inject constructor parameter into ${providerType.name}; use a class service dependency.`);
                    return resolveProvider(dependency);
                });
                const instance=new providerType(...args);
                instances.set(providerType,instance);
                return instance;
            }
            finally{
                resolving.delete(providerType);
            }
        };

        service.services.forEach((value:InternalService)=>{
            value.parent=resolveProvider(value.providerType);
            value.function=value.parent[value.functionName];
        });

        service.externalServices.forEach((value:ExternalService|ExternalService[])=>{
            if(Array.isArray(value))
            {
                value.forEach((srv:ExternalService)=>{
                    srv.parent=resolveProvider(srv.providerType);
                    srv.function=srv.parent[srv.functionName];
                });
                return;
            }

            const parent=resolveProvider(value.providerType);
            if(parent[value.functionName])
            {
                value.function=parent[value.functionName];
                value.parent=parent;
            }
        });

        return service;
    }
}

export const routeInstanceBinder=new RouteInstanceBinder();

