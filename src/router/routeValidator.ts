import { OriModelBase } from "../..";
import ArgModel from "../models/argModel";
import RouteErrorMessage from "./routeErrorMessage";

export default class RouteValidator
{
    validateRequired(arg:ArgModel,value:any)
    {
        if(arg.isRequired && !value)
        {
            return arg.name+' required';
        }
        return null;
    }

    validateRequiredExternal(arg:ArgModel,value:any)
    {
        if(arg.isRequired && !value)
        {
            return '['+arg.name+', required],';
        }
        return null;
    }

    validateConvertedArgument(arg:ArgModel,value:any)
    {
        if(value instanceof OriModelBase)
        {
            let validate=value.isValid();
            if(validate!==true)
            {
                return {
                    data:{error:validate,name:arg.name},
                    message:'parameter validation',
                    code:RouteErrorMessage.validationError
                };
            }
        }
        return null;
    }
}

export const routeValidator=new RouteValidator();

