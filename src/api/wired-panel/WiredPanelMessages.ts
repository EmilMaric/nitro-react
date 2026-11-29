import { IMessageComposer, IMessageDataWrapper, IMessageEvent, IMessageParser, MessageEvent } from '@nitrots/nitro-renderer';
import { GetCommunication } from '../nitro';

// Hotel-only messages for the WIRED Control Panel (EmilMaric/hotel-docker#14). The ids match the emulator's
// Incoming/Outgoing constants and are unused by the renderer.
const WIRED_PANEL_DATA = 9310;
const WIRED_PANEL_OPEN = 9300;
const WIRED_PANEL_SAVE_CONTROL = 9301;
const WIRED_PANEL_DELETE_CONTROL = 9302;

export const WIRED_PANEL_CLASSNAME = 'wired_control_panel';

export interface IWiredPanelItem
{
    itemId: number;
    spriteId: number;
    category: number;
    name: string;
}

export interface IWiredPanelControl
{
    id: number;
    name: string;
    items: IWiredPanelItem[];
}

export class WiredPanelDataParser implements IMessageParser
{
    private _panelItemId: number;
    private _controls: IWiredPanelControl[];

    public flush(): boolean
    {
        this._panelItemId = 0;
        this._controls = [];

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
            const items: IWiredPanelItem[] = [];

            let itemCount = wrapper.readInt();

            while(itemCount > 0)
            {
                items.push({ itemId: wrapper.readInt(), spriteId: wrapper.readInt(), category: wrapper.readInt(), name: wrapper.readString() });

                itemCount--;
            }

            this._controls.push({ id, name, items });

            controlCount--;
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
export class WiredPanelSaveControlComposer extends WiredPanelComposer<[ number, string ]>
{
    constructor(controlId: number, name: string)
    {
        super();

        this._data = [ controlId, name ];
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

export const RegisterWiredPanelMessages = () =>
{
    GetCommunication().connection.registerMessages({
        events: new Map<number, Function>([
            [ WIRED_PANEL_DATA, WiredPanelDataEvent ]
        ]),
        composers: new Map<number, Function>([
            [ WIRED_PANEL_OPEN, WiredPanelOpenComposer ],
            [ WIRED_PANEL_SAVE_CONTROL, WiredPanelSaveControlComposer ],
            [ WIRED_PANEL_DELETE_CONTROL, WiredPanelDeleteControlComposer ]
        ])
    });
}
