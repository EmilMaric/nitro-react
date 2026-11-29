import { IMessageComposer, IMessageDataWrapper, IMessageEvent, IMessageParser, MessageEvent } from '@nitrots/nitro-renderer';
import { GetCommunication } from '../nitro';

// Hotel-only messages for the WIRED Control Panel (EmilMaric/hotel-docker#14). The ids match the emulator's
// Incoming/Outgoing constants and are unused by the renderer.
const WIRED_PANEL_DATA = 9310;
const WIRED_PANEL_OPEN = 9300;
const WIRED_PANEL_SAVE_CONTROL = 9301;
const WIRED_PANEL_DELETE_CONTROL = 9302;
const WIRED_PANEL_ADD_ITEM = 9303;
const WIRED_PANEL_REMOVE_ITEM = 9304;
const WIRED_PANEL_OPEN_ITEM = 9305;
const WIRED_PANEL_COPY_CONTROL = 9306;

export const WIRED_PANEL_CLASSNAME = 'wired_control_panel';

export class WiredPanelCategory
{
    public static TRIGGER: number = 0;
    public static CONDITION: number = 1;
    public static EFFECT: number = 2;
}

export interface IWiredPanelItem
{
    itemId: number;
    spriteId: number;
    category: number;
    name: string;
}

// How a control runs its effects and checks its conditions; replaces the WIRED extras of a stack.
export class WiredPanelEffectMode
{
    public static ALL: number = 0;
    public static RANDOM: number = 1;
    public static IN_TURN: number = 2;
}

export class WiredPanelConditionMode
{
    public static ALL: number = 0;
    public static ANY: number = 1;
}

export interface IWiredPanelControl
{
    id: number;
    name: string;
    enabled: boolean;
    effectMode: number;
    conditionMode: number;
    items: IWiredPanelItem[];
}

export interface IWiredPanelType
{
    baseItemId: number;
    spriteId: number;
    category: number;
    name: string;
}

export class WiredPanelDataParser implements IMessageParser
{
    private _panelItemId: number;
    private _controls: IWiredPanelControl[];
    private _types: IWiredPanelType[];

    public flush(): boolean
    {
        this._panelItemId = 0;
        this._controls = [];
        this._types = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._panelItemId = wrapper.readInt();

        let controlCount = wrapper.readInt();

        while(controlCount > 0)
        {
            const id = wrapper.readInt();
            const name = wrapper.readString();
            const enabled = wrapper.readBoolean();
            const effectMode = wrapper.readInt();
            const conditionMode = wrapper.readInt();
            const items: IWiredPanelItem[] = [];

            let itemCount = wrapper.readInt();

            while(itemCount > 0)
            {
                items.push({ itemId: wrapper.readInt(), spriteId: wrapper.readInt(), category: wrapper.readInt(), name: wrapper.readString() });

                itemCount--;
            }

            this._controls.push({ id, name, enabled, effectMode, conditionMode, items });

            controlCount--;
        }

        let typeCount = wrapper.readInt();

        while(typeCount > 0)
        {
            this._types.push({ baseItemId: wrapper.readInt(), spriteId: wrapper.readInt(), category: wrapper.readInt(), name: wrapper.readString() });

            typeCount--;
        }

        return true;
    }

    public get panelItemId(): number
    {
        return this._panelItemId;
    }

    public get controls(): IWiredPanelControl[]
    {
        return this._controls;
    }

    public get types(): IWiredPanelType[]
    {
        return this._types;
    }
}

export class WiredPanelDataEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, WiredPanelDataParser);
    }

    public getParser(): WiredPanelDataParser
    {
        return this.parser as WiredPanelDataParser;
    }
}

abstract class WiredPanelComposer<T extends unknown[]> implements IMessageComposer<T>
{
    protected _data: T;

    public getMessageArray(): T
    {
        return this._data;
    }

    public dispose(): void
    {
        return;
    }
}

export class WiredPanelOpenComposer extends WiredPanelComposer<[]>
{
    constructor()
    {
        super();

        this._data = [];
    }
}

/** Creates a control (controlId 0) or renames one. */
export class WiredPanelSaveControlComposer extends WiredPanelComposer<[ number, string, boolean, number, number ]>
{
    constructor(controlId: number, name: string, enabled: boolean, effectMode: number, conditionMode: number)
    {
        super();

        this._data = [ controlId, name, enabled, effectMode, conditionMode ];
    }
}

/** Copies a control, with its triggers, conditions and effects and their settings. */
export class WiredPanelCopyControlComposer extends WiredPanelComposer<[ number ]>
{
    constructor(controlId: number)
    {
        super();

        this._data = [ controlId ];
    }
}

/** Deletes one or more controls: the count, then the control ids. */
export class WiredPanelDeleteControlComposer extends WiredPanelComposer<number[]>
{
    constructor(...controlIds: number[])
    {
        super();

        this._data = [ controlIds.length, ...controlIds ];
    }
}

/** Adds a trigger, condition or effect to a control. */
export class WiredPanelAddItemComposer extends WiredPanelComposer<[ number, number ]>
{
    constructor(controlId: number, baseItemId: number)
    {
        super();

        this._data = [ controlId, baseItemId ];
    }
}

export class WiredPanelRemoveItemComposer extends WiredPanelComposer<[ number ]>
{
    constructor(itemId: number)
    {
        super();

        this._data = [ itemId ];
    }
}

/** Opens the existing WIRED editor for a box in a control. */
export class WiredPanelOpenItemComposer extends WiredPanelComposer<[ number ]>
{
    constructor(itemId: number)
    {
        super();

        this._data = [ itemId ];
    }
}

export const RegisterWiredPanelMessages = () =>
{
    GetCommunication().connection.registerMessages({
        events: new Map<number, Function>([
            [ WIRED_PANEL_DATA, WiredPanelDataEvent ]
        ]),
        composers: new Map<number, Function>([
            [ WIRED_PANEL_OPEN, WiredPanelOpenComposer ],
            [ WIRED_PANEL_SAVE_CONTROL, WiredPanelSaveControlComposer ],
            [ WIRED_PANEL_DELETE_CONTROL, WiredPanelDeleteControlComposer ],
            [ WIRED_PANEL_ADD_ITEM, WiredPanelAddItemComposer ],
            [ WIRED_PANEL_REMOVE_ITEM, WiredPanelRemoveItemComposer ],
            [ WIRED_PANEL_OPEN_ITEM, WiredPanelOpenItemComposer ],
            [ WIRED_PANEL_COPY_CONTROL, WiredPanelCopyControlComposer ]
        ])
    });
}

// The boxes on the panel aren't in the room, so the WIRED editor's "you don't own this furni" check can't find them.
const panelItemIds = new Set<number>();

export const SetWiredPanelItemIds = (controls: IWiredPanelControl[]) =>
{
    panelItemIds.clear();

    for(const control of controls) for(const item of control.items) panelItemIds.add(item.itemId);
}

export const IsWiredPanelItem = (itemId: number) => panelItemIds.has(itemId);
