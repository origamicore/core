import {DataInput, OriInjectable, OriService} from '../../index';

@OriInjectable({domain:'parameter-fixture'})
export class ParameterFixture {
    name = 'parameter-fixture';
    @OriService({isPublic:true})
    async login(username:string, password:string) {
        return {username, password};
    }

    @OriService({isPublic:true})
    async mixed(username:string, @DataInput({service:'password'}) secret:string) {
        return {username, secret};
    }
}
