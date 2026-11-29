import { GetConfiguration } from '../GetConfiguration';
import { GetRoomEngine } from './GetRoomEngine';

/**
 * Lets a furni use another furni's catalog and inventory icon, from the `furni.asset.icon.overrides` setting
 * ({ "<classname>": "<classname whose icon to use>" }). Icons come from the upstream SWF pack, so hotel-only furni
 * that reuse an existing sprite would otherwise have no icon.
 */
export const ApplyFurniIconOverrides = () =>
{
    const overrides = GetConfiguration<{ [index: string]: string }>('furni.asset.icon.overrides', null);

    if(!overrides || !Object.keys(overrides).length) return;

    const contentLoader = GetRoomEngine().roomContentLoader;

    if(!contentLoader) return;

    const getAssetIconUrl = contentLoader.getAssetIconUrl.bind(contentLoader);

    contentLoader.getAssetIconUrl = (type: string, colorIndex: string) => getAssetIconUrl(((type && overrides[type]) || type), colorIndex);
}
