import ErrorModel from "../../models/errorModel";
import ModelRegistry from "../modelRegistry";

class OriModelBase {
    public isValid(): string | true {
        return ModelRegistry.validateObject(this.constructor.name, this);
    }

    clearByTag(tag: string) {
        let tags = ModelRegistry.getByTag(this.constructor.name, tag);
        if (tags) {
            for (var tag of tags) {
                if (this[tag]) {
                    this[tag] = null;
                }
            }
        }
    }

    removeByTag(tag: string) {
        let tags = ModelRegistry.getByTag(this.constructor.name, tag);
        if (tags) {
            for (var tag of tags) {
                if (this[tag]) {
                    delete this[tag];
                }
            }
        }
    }

    toJSON() {
        var copy: any = {};
        for (let prop in this) {
            if (prop[0] == '@') continue;
            copy[prop] = this[prop];
        }
        var model = ModelRegistry.getModel(this.constructor.name);
        for (let prop of model.props) {
            if (prop.readOnly) {
                copy[prop.name] = prop.readOnly(this);
            } else {
                copy[prop.name] = this['@' + prop.name];
            }
        }
        return copy;
    }
}

export default OriModelBase;
export { OriModelBase, OriModelBase as IOriModel };
