/** Settings asked to delete this account (its key); `DeletingHost` does it, over the whole app. */
export const deleteRequest = $state<{ agent: string }>({ agent: '' });
