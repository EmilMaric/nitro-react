import { RoomEngineObjectEvent, RoomObjectCategory, RoomSessionEvent } from '@nitrots/nitro-renderer';
import { useCallback, useEffect, useState } from 'react';
import { useBetween } from 'use-between';
import { GetRoomEngine, IWiredPanelControl, SendMessageComposer, WIRED_PANEL_CLASSNAME, WiredPanelDataEvent, WiredPanelOpenComposer } from '../../api';
import { useMessageEvent, useRoomEngineEvent, useRoomSessionManagerEvent } from '../events';

export interface IWiredPanelData
{
    panelItemId: number;
    controls: IWiredPanelControl[];
}

const useWiredPanelState = () =>
{
    const [ isVisible, setIsVisible ] = useState<boolean>(false);
    const [ panel, setPanel ] = useState<IWiredPanelData>(null);

    const open = () => SendMessageComposer(new WiredPanelOpenComposer());

    const close = () => setIsVisible(false);

    useMessageEvent<WiredPanelDataEvent>(WiredPanelDataEvent, event =>
    {
        const parser = event.getParser();
        const controls = parser.controls;

        setPanel({ panelItemId: parser.panelItemId, controls });
        setIsVisible(true);
    });

    useRoomSessionManagerEvent<RoomSessionEvent>(RoomSessionEvent.ENDED, event =>
    {
        close();
        setPanel(null);
    });

    return { isVisible, panel, open, close };
}

export const useWiredPanel = () => useBetween(useWiredPanelState);

/** Whether the room has a WIRED Control Panel on its walls. */
export const useHasWiredPanel = (roomId: number) =>
{
    const [ hasPanel, setHasPanel ] = useState<boolean>(false);

    const update = useCallback(() =>
    {
        if(!roomId)
        {
            setHasPanel(false);

            return;
        }

        const objects = GetRoomEngine().getRoomObjects(roomId, RoomObjectCategory.WALL);

        setHasPanel(!!objects && objects.some(object => (object.type === WIRED_PANEL_CLASSNAME)));
    }, [ roomId ]);

    useEffect(() => update(), [ update ]);

    useRoomEngineEvent<RoomEngineObjectEvent>([ RoomEngineObjectEvent.ADDED, RoomEngineObjectEvent.REMOVED ], event =>
    {
        if((event.roomId !== roomId) || (event.category !== RoomObjectCategory.WALL)) return;

        // On REMOVED the object may still be in the room until this event is handled.
        setTimeout(update, 0);
    });

    return hasPanel;
}
