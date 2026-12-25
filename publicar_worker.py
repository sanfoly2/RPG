import json, os, getpass, uuid, urllib.request, urllib.error
BASE = 'https://api.cloudflare.com/client/v4'
NOME = 'epicos-online'
codigo = open(os.path.expanduser('~/RPG/worker-online/index.js'), 'rb').read()
token = getpass.getpass('Cole o token e aperte Enter (ele nao aparece na tela): ').strip()

def api(url, dados=None, tipo=None, metodo='GET'):
    req = urllib.request.Request(BASE + url, data=dados, method=metodo)
    req.add_header('Authorization', 'Bearer ' + token)
    if tipo: req.add_header('Content-Type', tipo)
    try:
        return json.load(urllib.request.urlopen(req, timeout=90))
    except urllib.error.HTTPError as e:
        print('ERRO', e.code, e.read().decode(errors='replace'))
        raise SystemExit(1)

contas = api('/accounts').get('result') or []
if len(contas) == 1:
    conta = contas[0]['id']
else:
    for c in contas: print(c['id'], c['name'])
    conta = input('Cole o Account ID: ').strip()

lim = uuid.uuid4().hex
def parte(nome, arquivo, tipo, conteudo):
    cab = f'--{lim}\r\nContent-Disposition: form-data; name="{nome}"'
    if arquivo: cab += f'; filename="{arquivo}"'
    return (cab + f'\r\nContent-Type: {tipo}\r\n\r\n').encode() + conteudo + b'\r\n'
corpo = (parte('metadata', None, 'application/json', json.dumps({'main_module': 'index.js'}).encode())
         + parte('index.js', 'index.js', 'application/javascript+module', codigo)
         + f'--{lim}--\r\n'.encode())
r = api(f'/accounts/{conta}/workers/scripts/{NOME}/content', corpo,
        'multipart/form-data; boundary=' + lim, 'PUT')
print('PUBLICADO' if r.get('success') else r)

teste = urllib.request.Request('https://epicos-online.silvasan356.workers.dev/online/dungeon/create',
    data=b'{"player":{"id":"teste"}}', headers={'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0'})
try:
    print('TESTE:', urllib.request.urlopen(teste, timeout=60).read().decode()[:80])
except Exception as e:
    print('TESTE falhou:', e)
