import { RoomEngineObjectEvent, RoomObjectCategory, RoomSessionEvent } from '@nitrots/nitro-renderer';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useBetween } from 'use-between';
import { GetRoomEngine, IWiredPanelControl, IWiredPanelType, SendMessageComposer, SetWiredPanelItemIds, WIRED_PANEL_CLASSNAME, WiredPanelAddItemComposer, WiredPanelConditionMode, WiredPanelCopyControlComposer, WiredPanelDataEvent, WiredPanelDeleteControlComposer, WiredPanelEffectMode, WiredPanelOpenComposer, WiredPanelOpenItemComposer, WiredPanelRemoveItemComposer, WiredPanelSaveControlComposer } from '../../api';
import { useMessageEvent, useRoomEngineEvent, useRoomSessionManagerEvent } from '../events';

export interface IWiredPanelData
{
    panelItemId: number;
    controls: IWiredPanelControl[];
    types: IWiredPanelType[];
}

const useWiredPanelState = () =>
{
    const [ isVisible, setIsVisible ] = useState<boolean>(false);
    const [ panel, setPanel ] = useState<IWiredPanelData>(null);
    // The control being edited; null shows the welcome screen or the control list.
    const [ selectedControlId, setSelectedControlId ] = useState<number>(null);
    const isCreating = useRef<boolean>(false);

    const open = () => SendMessageComposer(new WiredPanelOpenComposer());

    const close = () =>
    {
        setIsVisible(false);
        setSelectedControlId(null);
    }

    const createControl = () =>
    {
        isCreating.current = true;

        SendMessageComposer(new WiredPanelSaveControlComposer(0, '', true, WiredPanelEffectMode.ALL, WiredPanelConditionMode.ALL));
    }

    const saveControl = (controlId: number, name: string, enabled: boolean, effectMode: number, conditionMode: number) => SendMessageComposer(new WiredPanelSaveControlComposer(controlId, name, enabled, effectMode, conditionMode));

    const copyControl = (controlId: number) => SendMessageComposer(new WiredPanelCopyControlComposer(controlId));

    const deleteControls = (controlIds: number[]) =>
    {
        if(!controlIds.length) return;

        SendMessageComposer(new WiredPanelDeleteControlComposer(...controlIds));

        setSelectedControlId(null);
    }

    const addItem = (controlId: number, baseItemId: number) => SendMessageComposer(new WiredPanelAddItemComposer(controlId, baseItemId));

    const removeItem = (itemId: number) => SendMessageComposer(new WiredPanelRemoveItemComposer(itemId));

    const openItem = (itemId: number) => SendMessageComposer(new WiredPanelOpenItemComposer(itemId));

    useMessageEvent<WiredPanelDataEvent>(WiredPanelDataEvent, event =>
    {
        const parser = event.getParser();
        const controls = parser.controls;

        SetWiredPanelItemIds(controls);

        setPanel({ panelItemId: parser.panelItemId, controls, types: parser.types });
        setIsVisible(true);

        setSelectedControlId(prevValue =>
        {
            // A control was just added: open it.
            if(isCreating.current)
            {
                isCreating.current = false;

                if(controls.length) return controls[controls.length - 1].id;
            }

            if((prevValue !== null) && !controls.find(control => (control.id === prevValue))) return null;

            return prevValue;
        });
    });

    useRoomSessionManagerEvent<RoomSessionEvent>(RoomSessionEvent.ENDED, event =>
    {
        close();
        setPanel(null);
        SetWiredPanelItemIds([]);
    });

    return { isVisible, panel, selectedControlId, setSelectedControlId, open, close, createControl, saveControl, copyControl, deleteControls, addItem, removeItem, openItem };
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
