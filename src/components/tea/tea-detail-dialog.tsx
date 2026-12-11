"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, Factory, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Stars } from "@/components/tasting/star-rating";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TastingList } from "@/components/tasting/tasting-list";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORY_META } from "@/lib/categories";
import type { TheteaIndex } from "@/lib/thetea";
import type { RegionIndex } from "@/lib/regions";
import { groupOrigins, originKey, UNNAMED_SPOT } from "@/lib/towns";
import type { Gathering, Tasting, Tea, TeaOrigin } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TeaFigures } from "./tea-figures";
import { CategoryBadge, TeaSeal, TeaThumb } from "./tea-visual";
import { TheteaPanel } from "./thetea-panel";

export type DetailTab = "info" | "thetea" | "products" | "tastings";

/** 「백과」 탭 (thetea.app 백과사전)에 필요한 것들 */
export interface TheteaTab {
  index: TheteaIndex | null;
  error: string | null;
  onLink: (tea: Tea, slug: string | null) => Promise<void>;
}

/** 제품(하위 차) 탭에 필요한 것들 */
export interface ProductPanel {
  /** 지금 보는 것이 제품이면 그 상위 차 */
  parent: Tea | null;
  /** 지금 보는 차의 제품 목록 */
  products: Tea[];
  stats: Map<string, { count: number; avg: number | null }>;
  onOpen: (teaId: string) => void;
  onAdd: () => void;
}

/** 이 차를 마신 티끌 모임 */
export interface ClubPanel {
  gatherings: Gathering[];
  onOpen: (id: string) => void;
}

/** 상세 창의 「마신 기록」 탭에 필요한 것들 */
export interface TastingPanel {
  tastings: Tasting[];
  error: string | null;
  tab: DetailTab;
  onTabChange: (tab: DetailTab) => void;
  onAdd: () => void;
  onEdit: (t: Tasting) => void;
  onDelete: (t: Tasting) => void;
  /** 제품의 기록이 섞여 있을 때 그 제품 이름 */
  labelOf?: (t: Tasting) => string | null;
}

/** 세부 정보가 열릴 때 제목 → 탭 순서로 차례차례 떠오르게 */
const STAGGER = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } } };
const RISE = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const } },
};

export function TeaDetailDialog({
  tea,
  onOpenChange,
  regions,
  admin,
  onEdit,
  onDelete,
  onShowOrigin,
  tasting,
  product,
  thetea,
  club,
}: {
  tea: Tea | null;
  onOpenChange: (open: boolean) => void;
  regions: RegionIndex | null;
  admin: boolean;
  onEdit: (tea: Tea) => void;
  onDelete: (tea: Tea) => void;
  onShowOrigin: (origin: TeaOrigin) => void;
  tasting: TastingPanel;
  product: ProductPanel;
  thetea: TheteaTab;
  club?: ClubPanel;
}) {
  return (
    <Dialog open={!!tea} onOpenChange={onOpenChange}>
      {/* 열릴 때 아래에서 살짝 떠오르고, 닫힐 때는 빠르게 가라앉음 */}
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 ease-[cubic-bezier(0.32,0.72,0,1)] data-open:duration-[420ms] data-open:slide-in-from-bottom-6 data-open:zoom-in-[0.97] data-closed:duration-150 data-closed:slide-out-to-bottom-3 data-closed:zoom-out-[0.98] motion-reduce:data-open:slide-in-from-bottom-0 motion-reduce:data-closed:slide-out-to-bottom-0 sm:max-w-2xl">
        {tea && (
          <TeaDetail
            key={tea.id}
            tea={tea}
            regions={regions}
            admin={admin}
            onEdit={onEdit}
            onDelete={onDelete}
            onShowOrigin={onShowOrigin}
            tasting={tasting}
            product={product}
            thetea={thetea}
            club={club}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TeaDetail({
  tea,
  regions,
  admin,
  onEdit,
  onDelete,
  onShowOrigin,
  tasting,
  product,
  thetea,
  club,
}: {
  tea: Tea;
  regions: RegionIndex | null;
  admin: boolean;
  onEdit: (tea: Tea) => void;
  onDelete: (tea: Tea) => void;
  onShowOrigin: (origin: TeaOrigin) => void;
  tasting: TastingPanel;
  product: ProductPanel;
  thetea: TheteaTab;
  club?: ClubPanel;
}) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const meta = CATEGORY_META[tea.category];
  const theteaEntry = thetea.index?.linked(tea).entry ?? null;
  const images = tea.images;
  const go = (d: number) => {
    setDir(d);
    setIndex((i) => (i + d + images.length) % images.length);
  };

  return (
    <div>
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-t-lg bg-muted">
        {/* 처음 열릴 때 사진이 살짝 확대된 채로 들어와 제자리로 */}
        <motion.div
          className="absolute inset-0"
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
        {images.length ? (
          <AnimatePresence initial={false} custom={dir}>
            <motion.img
              key={images[index]}
              src={images[index]}
              alt={tea.name_ko}
              custom={dir}
              className="absolute inset-0 size-full object-cover"
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              drag={images.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => Math.abs(info.offset.x) > 60 && go(info.offset.x < 0 ? 1 : -1)}
            />
          </AnimatePresence>
        ) : (
          <TeaSeal tea={tea} className="absolute inset-0 text-4xl" />
        )}
        </motion.div>
        {images.length > 1 && (
          <>
            <Button
              size="icon"
              variant="secondary"
              className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-background/70 backdrop-blur"
              onClick={() => go(-1)}
              aria-label="이전 사진"
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-background/70 backdrop-blur"
              onClick={() => go(1)}
              aria-label="다음 사진"
            >
              <ChevronRight />
            </Button>
            <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
              {images.map((src, i) => (
                <button
                  key={src}
                  aria-label={`${i + 1}번 사진`}
                  onClick={() => {
                    setDir(i > index ? 1 : -1);
                    setIndex(i);
                  }}
                  className={cn("h-1.5 rounded-full bg-white/70 transition-all", i === index ? "w-5 bg-white" : "w-1.5")}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <motion.div className="space-y-5 p-6" initial="hidden" animate="show" variants={STAGGER}>
        <motion.div className="space-y-2" variants={RISE}>
          {product.parent && (
            <button
              onClick={() => product.onOpen(product.parent!.id)}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
            >
              <ChevronLeft className="size-4" />
              <span className="font-zh">{product.parent.name_zh}</span> {product.parent.name_ko}
            </button>
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={tea.category} />
            {tea.maker && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px]">
                <Factory className="size-3" />
                <span className="font-zh">{tea.maker}</span>
              </span>
            )}
          </div>
          <DialogTitle className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-zh text-3xl font-normal tracking-wide dark:brightness-[1.9] dark:saturate-[0.9]" style={{ color: meta.color }}>
              {tea.name_zh}
            </span>
            {tea.name_zh_trad && tea.name_zh_trad !== tea.name_zh && (
              <span className="font-zh text-xl text-muted-foreground">{tea.name_zh_trad}</span>
            )}
          </DialogTitle>
          <DialogDescription className="font-heading text-lg text-foreground">
            {tea.name_ko !== tea.name_zh ? tea.name_ko : null}
          </DialogDescription>
        </motion.div>

        <motion.div variants={RISE}>
        {/* 탭을 바꾸면 내용이 살짝 떠오르며 나타남 */}
        <Tabs
          value={tasting.tab}
          onValueChange={(v) => tasting.onTabChange(v as DetailTab)}
          className="[&_[data-slot=tabs-content]]:animate-in [&_[data-slot=tabs-content]]:fade-in-0 [&_[data-slot=tabs-content]]:slide-in-from-bottom-2 [&_[data-slot=tabs-content]]:duration-300 [&_[data-slot=tabs-content]]:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:[&_[data-slot=tabs-content]]:animate-none"
        >
          <TabsList className="w-full">
            <TabsTrigger value="info">차 정보</TabsTrigger>
            <TabsTrigger value="thetea">
              <BookOpen className="size-3.5" />
              백과
            </TabsTrigger>
            {!product.parent && (
              <TabsTrigger value="products">
                제품{product.products.length > 0 && <span className="text-primary">{product.products.length}</span>}
              </TabsTrigger>
            )}
            <TabsTrigger value="tastings">
              마신 기록{tasting.tastings.length > 0 && <span className="text-primary">{tasting.tastings.length}</span>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="thetea" className="pt-3">
            <TheteaPanel
              tea={tea}
              index={thetea.index}
              indexError={thetea.error}
              admin={admin}
              onLink={(slug) => thetea.onLink(tea, slug)}
            />
          </TabsContent>

          <TabsContent value="tastings" className="pt-3">
            <TastingList
              tastings={tasting.tastings}
              admin={admin}
              error={tasting.error}
              onAdd={tasting.onAdd}
              onEdit={tasting.onEdit}
              onDelete={tasting.onDelete}
              labelOf={tasting.labelOf}
            />
          </TabsContent>

          {!product.parent && (
            <TabsContent value="products" className="space-y-3 pt-3">
              <div className="flex items-center gap-2 rounded-lg bg-muted/60 px-4 py-3 text-sm">
                <span className="text-muted-foreground">
                  {product.products.length
                    ? `${product.products.length}개 제품`
                    : "차창·브랜드별 제품(예: 7542, 7572)을 따로 등록할 수 있어요."}
                </span>
                {admin && (
                  <Button size="sm" className="ml-auto" onClick={product.onAdd}>
                    <Plus /> 제품 추가
                  </Button>
                )}
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {product.products.map((p) => {
                  const st = product.stats.get(p.id);
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => product.onOpen(p.id)}
                        className="flex w-full gap-3 rounded-lg border bg-card p-2.5 text-left transition hover:border-foreground/20"
                      >
                        <TeaThumb tea={p} className="size-14 shrink-0 rounded-lg text-[10px]" />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-zh truncate font-normal">{p.name_zh || p.name_ko}</div>
                          {p.name_ko && p.name_ko !== p.name_zh && (
                            <div className="truncate text-xs text-muted-foreground">{p.name_ko}</div>
                          )}
                          {p.maker && <div className="font-zh truncate text-xs text-muted-foreground">{p.maker}</div>}
                          {st && st.count > 0 && (
                            <div className="flex items-center gap-1 text-[11px] text-seal">
                              {st.count}번 마심 <Stars value={st.avg == null ? null : Math.round(st.avg * 2) / 2} size="size-2.5" />
                            </div>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </TabsContent>
          )}

          <TabsContent value="info" className="space-y-5 pt-3">
            {tea.origins.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium tracking-wider text-muted-foreground">
                  산지 · 産地
                  {tea.origins.length > 1 && (
                    <span className="rounded-full bg-secondary px-2 py-0.5 tracking-normal text-seal">
                      같은 차가 {tea.origins.length}곳에서 나요 · 지도에서 점선으로 이어져요
                    </span>
                  )}
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {groupOrigins(tea.origins).map((group) => {
                    const o = group[0];
                    const parents = o.path
                      .slice(0, -1)
                      .map((c) => regions?.[c]?.n)
                      .filter(Boolean)
                      .join(" ");
                    if (group.length === 1) {
                      return (
                        <li key={originKey(o)}>
                          <button
                            onClick={() => onShowOrigin(o)}
                            className="flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm transition hover:border-primary hover:bg-secondary"
                          >
                            <MapPin className="size-3.5 text-muted-foreground" />
                            <span className="text-muted-foreground">{parents}</span>
                            <span className="font-zh font-normal">{o.name_zh}</span>
                            <span>{o.name_ko}</span>
                            {o.detail && (
                              <>
                                <span className="text-muted-foreground">›</span>
                                <span className="font-zh font-normal">{o.detail.name_zh}</span>
                                <span>{o.detail.name_ko || (!o.detail.name_zh && "📍")}</span>
                              </>
                            )}
                          </button>
                        </li>
                      );
                    }
                    // 같은 구역의 여러 산지에서 나는 차: 한 묶음으로, 산지마다 눌러서 지도에서 보기
                    return (
                      <li key={o.adcode} className="w-full">
                        <div className="rounded-lg border border-seal/30 bg-seal/[0.04] px-3 py-2 text-sm">
                          <button
                            onClick={() => onShowOrigin({ ...o, detail: undefined })}
                            className="flex flex-wrap items-center gap-1 text-left hover:text-primary"
                          >
                            <MapPin className="size-3.5 text-muted-foreground" />
                            <span className="text-muted-foreground">{parents}</span>
                            <span className="font-zh font-normal">{o.name_zh}</span>
                            <span>{o.name_ko}</span>
                            <span className="ml-1 rounded-full bg-secondary px-1.5 text-[11px] font-medium text-seal">
                              같은 차 · {group.length}곳에서
                            </span>
                          </button>
                          <ul className="mt-1.5 flex flex-wrap gap-1 pl-4">
                            {group.map((g) => (
                              <li key={originKey(g)}>
                                <button
                                  onClick={() => onShowOrigin(g)}
                                  className="flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-[13px] transition hover:border-primary hover:bg-secondary"
                                >
                                  {g.detail ? (
                                    <>
                                      {g.detail.lng != null && <MapPin className="size-3 text-muted-foreground" />}
                                      <span className="font-zh font-normal">{g.detail.name_zh}</span>
                                      <span>{g.detail.name_ko || (!g.detail.name_zh && UNNAMED_SPOT)}</span>
                                    </>
                                  ) : (
                                    <span>전역</span>
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {tea.description && (
              <p className="whitespace-pre-line leading-7 text-foreground/90">{tea.description}</p>
            )}

            <TeaFigures figures={tea.figures} />

            {theteaEntry && (
              <button
                onClick={() => tasting.onTabChange("thetea")}
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition hover:border-foreground/20 hover:bg-muted/40"
              >
                <BookOpen className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="text-muted-foreground">백과사전 </span>
                  <b className="font-medium">{theteaEntry.k}</b>
                  {theteaEntry.c && <span className="font-zh text-muted-foreground"> {theteaEntry.c}</span>}
                  <span className="block text-xs text-muted-foreground">분류·역사·제다·맛·우리는 법·보관까지 장별로 정리된 글</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            )}

            {club && club.gatherings.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="text-xs font-medium tracking-wider text-muted-foreground">
                  티끌 모임에서 마셨어요 · <span className="font-zh">茶會</span>
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {club.gatherings.map((g) => (
                    <li key={g.id}>
                      <button
                        onClick={() => club.onOpen(g.id)}
                        className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm transition hover:border-seal/50 hover:bg-seal/5"
                      >
                        <Users className="size-3.5 text-muted-foreground" />
                        <span className="tabular-nums">{g.held_on.replaceAll("-", ".")}</span>
                        <span className="text-muted-foreground">
                          {g.title || (g.kind === "regular" ? "정기모임" : "벙개모임")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-lg p-3 text-xs leading-5" style={{ background: meta.soft, color: meta.color }}>
              <b>
                {meta.ko} {meta.hanja}
              </b>{" "}
              — {meta.desc}
            </div>

            {admin && (
              <div className="flex justify-end gap-2 border-t pt-4">
                {confirming ? (
                  <>
                    <span className="mr-auto self-center text-sm text-destructive">정말 삭제할까요?</span>
                    <Button variant="ghost" onClick={() => setConfirming(false)}>
                      취소
                    </Button>
                    <Button variant="destructive" onClick={() => onDelete(tea)}>
                      <Trash2 /> 삭제
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" className="text-destructive" onClick={() => setConfirming(true)}>
                      <Trash2 /> 삭제
                    </Button>
                    <Button onClick={() => onEdit(tea)}>
                      <Pencil /> 수정
                    </Button>
                  </>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
        </motion.div>
      </motion.div>
    </div>
  );
}
