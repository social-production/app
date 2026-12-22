cd $(dirname $0); export LD_PRELOAD=$PWD/noipv6.so HOME=/tmp/dh SP_BOOTSTRAP_URL=http://127.0.0.1:4433 SP_NET_LOG=1; rm -rf /tmp/dh; mkdir -p /tmp/dh
unset HTTPS_PROXY HTTP_PROXY https_proxy http_proxy ALL_PROXY all_proxy; export NO_PROXY=*
xvfb-run -a -s '-screen 0 1280x900x24' bash -c '/root/.cargo/bin/tauri-driver > driver.log 2>&1 & d=$!; sleep 2; node desk.mjs $PWD/social-production $PWD/shots; kill $d'
