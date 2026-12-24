## Default Permission

Default permissions for the in-process Holochain plugin.

Included: signing zome calls, serving App API requests, and reading the saved
and default network settings.

Not included, and to be granted by name to the one window that needs them:

- `allow-sign-payload`: `sign_zome_call` signs the hash of a well-formed
  `ZomeCallParams`, so what it produces is only usable as the call it describes;
  `sign_payload` signs caller-chosen bytes with no such domain separation.
- `allow-set-user-network-config`: repoints the conductor's bootstrap and relay
  servers and restarts the app, so any webview that can call it can move the
  node onto servers of its choosing. Only the window with the settings screen
  should hold it.

#### This default permission set includes the following:

- `allow-sign-zome-call`
- `allow-app-request`
- `allow-get-user-network-config`
- `allow-default-user-network-config`

## Permission Table

<table>
<tr>
<th>Identifier</th>
<th>Description</th>
</tr>


<tr>
<td>

`hc:allow-app-request`

</td>
<td>

Enables the app_request command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-app-request`

</td>
<td>

Denies the app_request command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:allow-default-user-network-config`

</td>
<td>

Enables the default_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-default-user-network-config`

</td>
<td>

Denies the default_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:allow-get-user-network-config`

</td>
<td>

Enables the get_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-get-user-network-config`

</td>
<td>

Denies the get_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:allow-set-user-network-config`

</td>
<td>

Enables the set_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-set-user-network-config`

</td>
<td>

Denies the set_user_network_config command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:allow-sign-payload`

</td>
<td>

Enables the sign_payload command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-sign-payload`

</td>
<td>

Denies the sign_payload command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:allow-sign-zome-call`

</td>
<td>

Enables the sign_zome_call command without any pre-configured scope.

</td>
</tr>

<tr>
<td>

`hc:deny-sign-zome-call`

</td>
<td>

Denies the sign_zome_call command without any pre-configured scope.

</td>
</tr>
</table>
