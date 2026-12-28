"""Local list app. Run python server.py, then open the printed URL."""
import ast,json,sqlite3,sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler,HTTPServer
root=Path(__file__).resolve().parent
tree=ast.parse((root/'rules.py').read_text('utf8'))
assert len(tree.body)==1 and isinstance(tree.body[0],ast.FunctionDef)
for n in ast.walk(tree):
 if not isinstance(n,(ast.Module,ast.FunctionDef,ast.arguments,ast.arg,ast.If,ast.BoolOp,ast.And,ast.Or,ast.Not,ast.UnaryOp,ast.Compare,ast.Gt,ast.GtE,ast.Lt,ast.LtE,ast.Eq,ast.NotEq,ast.Is,ast.IsNot,ast.Call,ast.Name,ast.Load,ast.Store,ast.Assign,ast.Constant,ast.Attribute,ast.Return,ast.IfExp,ast.In,ast.NotIn,ast.Expr,ast.List,ast.Tuple,ast.USub)):
  raise ValueError(type(n).__name__)
 if isinstance(n,ast.Attribute) and n.attr not in ('strip','split','join','lower','casefold','startswith','endswith'):raise ValueError('method')
 if isinstance(n,ast.Name) and n.id.startswith('_'):raise ValueError('name')
scope={'__builtins__':dict(len=len,isinstance=isinstance,str=str)}
exec(compile(tree,'rules.py','exec'),scope)
db=sqlite3.connect(root/'data.sqlite')
db.execute('create table if not exists entries(id integer primary key,title text unique not null)')
class Handler(BaseHTTPRequestHandler):
 def send(self,code,obj):
  self.send_response(code)
  mime,body=obj if isinstance(obj,tuple) else ('application/json',json.dumps(obj).encode())
  self.send_header('Content-Type',mime+'; charset=utf-8')
  self.send_header('Cache-Control','no-store')
  self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'")
  self.end_headers()
  self.wfile.write(body)
 def do_GET(self):
  if self.path=='/api':return self.send(200,[x[0] for x in db.execute('select title from entries order by id desc')])
  if self.path not in ['/','/form.js','/board.js','/runtime.bundle']:return self.send(404,{})
  self.send(200,('text/html' if self.path=='/' else 'text/javascript',(root/('index.html' if self.path=='/' else self.path[1:])).read_bytes()))
 def do_POST(self):
  if self.path!='/api' or self.headers.get('Content-Type')!='application/json' or self.headers.get('Origin')!='http://127.0.0.1:'+str(self.server.server_port):return self.send(403,{})
  try:
   size=int(self.headers.get('Content-Length',0))
   if not 0<size<=4096:raise ValueError()
   title=scope['normalize'](json.loads(self.rfile.read(size))['title'])
   if not isinstance(title,str) or not title:raise ValueError()
   with db:db.execute('insert into entries(title) values(?)',(title,))
   self.send(201,{'title':title})
  except sqlite3.IntegrityError:self.send(409,{'error':'已在书架'})
  except (ValueError,TypeError,KeyError):self.send(400,{'error':'标题无效'})
if __name__=='__main__':
 server=HTTPServer(('127.0.0.1',0 if '--test' in sys.argv else 4179),Handler)
 print('http://127.0.0.1:'+str(server.server_port),flush=True)
 server.serve_forever()
