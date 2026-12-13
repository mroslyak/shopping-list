import {
  AppUser,
  AuditEvent,
  GroceryItem,
  GroceryList,
  NewItemInput,
  UpdateItemInput,
  UpdateListSettingsInput,
} from '../types';

export type Unsubscribe = () => void;

export interface GroceryDataService {
  mode: 'firebase' | 'demo';
  subscribeLists(
    user: AppUser,
    onUpdate: (lists: GroceryList[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe;
  createList(user: AppUser, name: string): Promise<GroceryList>;
  joinListByCode(user: AppUser, inviteCode: string): Promise<string>;
  updateListSettings(listId: string, settings: UpdateListSettingsInput): Promise<void>;
  subscribeItems(
    listId: string,
    onUpdate: (items: GroceryItem[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe;
  subscribeAuditHistory(
    listId: string,
    onUpdate: (events: AuditEvent[]) => void,
    onError: (err: Error) => void
  ): Unsubscribe;
  addItem(listId: string, user: AppUser, input: NewItemInput): Promise<void>;
  toggleItemChecked(listId: string, user: AppUser, item: GroceryItem): Promise<void>;
  updateItem(
    listId: string,
    user: AppUser,
    item: GroceryItem,
    updates: UpdateItemInput
  ): Promise<void>;
  deleteItem(listId: string, user: AppUser, item: GroceryItem): Promise<void>;
  clearCheckedItems(listId: string, user: AppUser, checkedItems: GroceryItem[]): Promise<void>;
}
