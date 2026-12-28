export type Project = { id: string; name: string; path: string };
export type Member = {
  autoRole?: string;
  autoPick?: boolean;
  routed?: boolean;
  id: string;
  name: string;
  role: string;
  persona: string;
  avatar: string;
  color: string;
  model: string;
  provider: string;
};
export type Provider = {
  providerId?: string;
  catalog?: string[];
  custom?: boolean;
  shared?: boolean;
  skill?: string;
  id: string;
  name: string;
  kind: string;
  url: string;
  model: string;
  hasKey?: boolean;
  key?: string;
  clear?: boolean;
};
export type Msg = {
  role: "user" | "assistant";
  member: string;
  name: string;
  text: string;
  flow?: string;
  hires?: import("./assistant").Hire[];
  joined?: string[];
  error?: boolean;
};
export type Mission = {
  connections?: { id: string; model: string; kind: string }[];
  format: "repo" | "code" | "checklist" | "markdown";
  title: string;
  roles: string[][];
  plan: string;
  why: string;
};
export type Thread = {
  pinned?: boolean;
  archived?: boolean;
  mission?: Mission & { author: string; reviewer: string; tester?: string };
  autoTeam?: boolean;
  manager?: string;
  contextStart?: number;
  room?: boolean;
  id: string;
  title: string;
  project: string;
  members: string[];
  messages: Msg[];
};
export type Layout = {
  left: number;
  right: number;
  showLeft: boolean;
  showRight: boolean;
  flip: boolean;
  theme: string;
};
export type Doc = {
  collapsed?: Record<string, boolean>;
  quiet?: boolean;
  personal?: { codex: string; dsh: string; local: string; api: string };
  projects: Project[];
  members: Member[];
  threads: Thread[];
  layout: Layout;
  project: string;
  thread: string;
};
export type Flow = {
  via?: Record<string, string>;
  autoTeam?: boolean;
  summary?: string;
  automation?: {
    skill: string;
    plugin: string;
    tool: string;
    via: string;
    checks?: number;
  };
  chat?: boolean;
  id: string;
  project: string;
  goal: string;
  thread?: string;
  reason?: string;
  route?: string;
  manager: string;
  status: string;
  next?: number;
  people: Record<string, string>;
  steps: {
    actual?: string;
    name: string;
    id: string;
    by?: string;
    text?: string;
  }[];
  events: { at: number; event: string }[];
  output?: {
    passed?: number;
    files?: string[];
    tests?: number;
    file: string;
    sha256: string;
    bytes: number;
  };
};
export type Note = {
  id: string;
  kind: string;
  body: string;
  pin: number;
  at: number;
  source: string;
};
export type Extension = {
  kind: string;
  name: string;
  detail: string;
  external?: boolean;
};
export type Safety = {
  policy: Record<string, string | boolean>;
  note: string;
  members: {
    id: string;
    name: string;
    model: string;
    reason?: string;
    until?: number;
  }[];
};
export type Bridge = {
  safety(x: {
    op: string;
    key?: string;
    value?: string | boolean;
  }): Promise<Safety>;
  extensions(x: { op: string; name?: string }): Promise<Extension[]>;
  projectTool(
    x: Record<string, unknown>,
  ): Promise<{ text: string; files?: string[] }>;
  memory(x: {
    scope: string;
    owner: string;
    op: string;
    body?: string;
    id?: string;
    pin?: boolean;
    active?: boolean;
  }): Promise<{ items: Note[]; enabled: boolean }>;
  organize(x: {
    id: string;
    goal: string;
    member: string;
    thread: string;
  }): Promise<Mission | { format: "chat"; answer: string }>;
  dispatch(x: {
    thread: string;
    project: string;
    members: string[];
    goal: string;
  }): Promise<Thread>;
  flows(): Promise<Flow[]>;
  startFlow(x: unknown): Promise<string>;
  control(x: { id: string; action: string }): Promise<void>;
  locate(id: string): Promise<void>;
  preview(id: string): Promise<void>;
  muse(): Promise<void>;
  executable(kind: string): Promise<string>;
  load(): Promise<{ doc: Doc | null; providers: Provider[] }>;
  save(d: Doc): Promise<void>;
  folder(): Promise<Project | null>;
  openFolder(id: string): Promise<void>;
  avatar(): Promise<string | null>;
  models(p: Provider): Promise<string[]>;
  provider(p: Provider): Promise<{ id: string; list: Provider[] }>;
  remove(id: string): Promise<Provider[]>;
  ask(x: {
    recruit?: boolean;
    id: string;
    member: string;
    thread: string;
    text: string;
  }): Promise<string>;
  stop(id: string): Promise<void>;
};
declare global {
  interface Window {
    desk: Bridge;
  }
}
