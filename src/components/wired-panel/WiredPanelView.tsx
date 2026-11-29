import { FC, useEffect, useState } from 'react';
import { FaPlus, FaTimes } from 'react-icons/fa';
import { GetSessionDataManager, IWiredPanelControl, IWiredPanelItem, IWiredPanelType, LocalizeText, WiredPanelCategory } from '../../api';
import { AutoGrid, Button, Column, Flex, LayoutFurniIconImageView, LayoutGridItem, NitroCardContentView, NitroCardHeaderView, NitroCardView, Text } from '../../common';
import { IWiredPanelData, useNotification, useWiredPanel } from '../../hooks';

const CATEGORIES = [
    { category: WiredPanelCategory.TRIGGER, key: 'triggers', className: 'btn-wired-trigger' },
    { category: WiredPanelCategory.CONDITION, key: 'conditions', className: 'btn-wired-condition' },
    { category: WiredPanelCategory.EFFECT, key: 'effects', className: 'btn-wired-effect' }
];

// "WIRED Trigger: User Walks On Furni" -> "User Walks On Furni"
const GetWiredName = (spriteId: number, fallback: string) =>
{
    const name = (GetSessionDataManager().getFloorItemData(spriteId)?.name || fallback || '');

    return name.replace(/^wired\s+(trigger|condition|effect|action|add-on)\s*:\s*/i, '');
}

// A list in the same style as the shop's page list: dark text on blue-grey rows, with the WIRED furni's icon.
const WiredPanelList: FC<{ rows: { key: number, spriteId?: number, name: string, extra?: string, title?: string, onClick?: () => void, onDoubleClick?: () => void, onRemove?: () => void }[], maxHeight?: number }> = props =>
{
    const { rows = [], maxHeight = 140 } = props;

    return (
        <Column className="nitro-catalog-navigation-grid-container wired-panel-list rounded p-1" overflow="auto" style={ { maxHeight } }>
            <AutoGrid gap={ 1 } columnCount={ 1 }>
                { rows.map(row =>
                    <LayoutGridItem key={ row.key } gap={ 1 } column={ false } title={ row.title } onClick={ row.onClick } onDoubleClick={ row.onDoubleClick }>
                        { (row.spriteId > 0) && <LayoutFurniIconImageView productType="s" productClassId={ row.spriteId } /> }
                        <Text grow truncate>{ row.name }</Text>
                        { row.extra && <Text small variant="muted">{ row.extra }</Text> }
                        { row.onRemove && <FaTimes className="fa-icon wired-panel-remove" title={ LocalizeText('wiredpanel.item.remove') } onClick={ event =>
                        {
                            event.stopPropagation();
                            row.onRemove();
                        } } /> }
                    </LayoutGridItem>) }
            </AutoGrid>
        </Column>
    );
}

export const WiredPanelView: FC<{}> = props =>
{
    const { isVisible = false, panel = null, selectedControlId = null, close = null, createControl = null } = useWiredPanel();

    if(!isVisible || !panel) return null;

    const selectedControl = ((selectedControlId !== null) && panel.controls.find(control => (control.id === selectedControlId))) || null;

    return (
        <NitroCardView uniqueKey="nitro-wired-panel" className="nitro-wired-panel" theme="primary-slim">
            <NitroCardHeaderView headerText={ LocalizeText('wiredpanel.title') } onCloseClick={ close } />
            <NitroCardContentView>
                { selectedControl && <WiredPanelControlView key={ selectedControl.id } panel={ panel } control={ selectedControl } /> }
                { !selectedControl && !panel.controls.length &&
                    <>
                        <Flex gap={ 3 } alignItems="center">
                            <Column gap={ 1 } grow>
                                <Text bold>{ LocalizeText('wiredpanel.welcome.title') }</Text>
                                <Text small>{ LocalizeText('wiredpanel.welcome.text') }</Text>
                                <Text small>{ LocalizeText('wiredpanel.welcome.start') }</Text>
                            </Column>
                            <Column center gap={ 1 } className="flex-shrink-0">
                                <Button variant="primary" classNames={ [ 'wired-panel-add' ] } onClick={ createControl }><FaPlus /></Button>
                                <Text small center>{ LocalizeText('wiredpanel.add.controls') }</Text>
                            </Column>
                        </Flex>
                        <Button fullWidth variant="secondary" onClick={ close }>{ LocalizeText('cancel') }</Button>
                    </> }
                { !selectedControl && !!panel.controls.length && <WiredPanelControlListView panel={ panel } /> }
            </NitroCardContentView>
        </NitroCardView>
    );
}

// The control list: click a control to edit it.
const WiredPanelControlListView: FC<{ panel: IWiredPanelData }> = props =>
{
    const { panel = null } = props;
    const { setSelectedControlId = null, close = null, createControl = null } = useWiredPanel();

    return (
        <>
            <Flex gap={ 3 }>
                <Column grow className="wired-panel-controls">
                    <WiredPanelList maxHeight={ 160 } rows={ panel.controls.map(control => ({ key: control.id, name: control.name, extra: control.items.length.toString(), title: control.name, onClick: () => setSelectedControlId(control.id) })) } />
                </Column>
                <Column center gap={ 1 } className="flex-shrink-0">
                    <Button variant="primary" classNames={ [ 'wired-panel-add' ] } onClick={ createControl }><FaPlus /></Button>
                    <Text small center>{ LocalizeText('wiredpanel.add.control') }</Text>
                </Column>
            </Flex>
            <Text small center>{ LocalizeText('wiredpanel.list.text') }</Text>
            <Button fullWidth variant="secondary" onClick={ close }>{ LocalizeText('cancel') }</Button>
        </>
    );
}

const WiredPanelControlView: FC<{ panel: IWiredPanelData, control: IWiredPanelControl }> = props =>
{
    const { panel = null, control = null } = props;
    const [ name, setName ] = useState<string>(control.name);
    const [ pickerCategory, setPickerCategory ] = useState<number>(null);
    const { setSelectedControlId = null, saveControl = null, deleteControls = null, addItem = null, removeItem = null, openItem = null } = useWiredPanel();
    const { showConfirm = null } = useNotification();

    useEffect(() => setName(control.name), [ control.name ]);

    const save = () =>
    {
        if(name.trim() !== control.name) saveControl(control.id, name);

        setSelectedControlId(null);
    }

    const pickType = (type: IWiredPanelType) =>
    {
        addItem(control.id, type.baseItemId);
        setPickerCategory(null);
    }

    const confirmDelete = () => showConfirm(LocalizeText('wiredpanel.delete.confirm', [ 'name' ], [ control.name ]), () => deleteControls([ control.id ]), null, null, null, LocalizeText('wiredpanel.delete'));

    return (
        <>
            <Flex gap={ 2 } alignItems="center">
                <Text bold>{ LocalizeText('wiredpanel.name') }</Text>
                <input type="text" className="form-control form-control-sm" maxLength={ 50 } value={ name } onChange={ event => setName(event.target.value) } onKeyDown={ event => ((event.key === 'Enter') && save()) } />
            </Flex>
            <div className="wired-panel-sections">
                { CATEGORIES.map(({ category, key, className }) =>
                {
                    const items = control.items.filter(item => (item.category === category));
                    const types = panel.types.filter(type => (type.category === category));
                    const isPicking = (pickerCategory === category);

                    return (
                        <Column key={ key } gap={ 1 } className={ 'wired-panel-section ' + key }>
                            <Button fullWidth classNames={ [ className ] } onClick={ () => setPickerCategory(prevValue => ((prevValue === category) ? null : category)) }>
                                <FaPlus className="fa-icon" />
                                { LocalizeText('wiredpanel.add.' + key) }
                            </Button>
                            { isPicking &&
                                <WiredPanelList rows={ types.map(type => ({ key: type.baseItemId, spriteId: type.spriteId, name: GetWiredName(type.spriteId, type.name), onClick: () => pickType(type) })) } /> }
                            { !isPicking && !items.length && <Text small center variant="muted">{ LocalizeText('wiredpanel.empty.' + key) }</Text> }
                            { !isPicking && !!items.length &&
                                <WiredPanelList rows={ items.map((item: IWiredPanelItem) => ({ key: item.itemId, spriteId: item.spriteId, name: GetWiredName(item.spriteId, item.name), title: LocalizeText('wiredpanel.item.hint'), onDoubleClick: () => openItem(item.itemId), onRemove: () => removeItem(item.itemId) })) } /> }
                        </Column>
                    );
                }) }
            </div>
            <Text small center variant="muted">{ LocalizeText('wiredpanel.item.hint') }</Text>
            <Flex gap={ 1 }>
                <Button fullWidth variant="success" onClick={ save }>{ LocalizeText('wiredpanel.save') }</Button>
                <Button fullWidth variant="secondary" onClick={ () => setSelectedControlId(null) }>{ LocalizeText('cancel') }</Button>
            </Flex>
            <Button fullWidth variant="danger" onClick={ confirmDelete }>{ LocalizeText('wiredpanel.delete') }</Button>
        </>
    );
}
