'use client';
import type {useArenaSessionExport} from '@/hooks/use-arena-session-export';
import {useLanguage} from '@/components/language-provider';
import {Button} from '@/components/ui/button';
import {ModalCard,ModalOverlay} from '@/components/ui/modal-shell';
import {CardHeader,CardTitle,CardDescription,CardContent} from '@/components/ui/card';
import {RichTextEditor} from '@/components/ui/rich-text-editor';
import {Download} from 'lucide-react';

export function ArenaDayExportDialog({session}: {session:ReturnType<typeof useArenaSessionExport>}) {
  const {copy:t} = useLanguage();
  const {exportDayKey,exportIntro,setExportIntro,activeExportDayKey,dayExport,matchDayGroups,closeDayExportModal,handleExportDayMatches} = session;
  if (!activeExportDayKey) return null;
  return (<ModalOverlay onClose={closeDayExportModal}>
          <ModalCard>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Download className="h-5 w-5" />
                {t({ it: 'Esporta partite', en: 'Export matches' })}
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                {matchDayGroups.find((entry) => entry.dayKey === exportDayKey)?.label}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {dayExport.loading?<p role="status">{t({it:'Caricamento export completo…',en:'Loading complete export…'})}</p>:null}
              {dayExport.error?<div role="alert"><p>{t({it:'Export non disponibile. Nessun testo parziale viene condiviso.',en:'Export unavailable. Partial text will not be shared.'})}</p><Button variant="outline" onClick={dayExport.retry}>{t({it:'Riprova',en:'Retry'})}</Button></div>:null}
              {dayExport.ready?<p className="mb-3 text-sm text-muted-foreground">{t({it:dayExport.matches.length===1?'1 partita':dayExport.matches.length+' partite',en:dayExport.matches.length===1?'1 match':dayExport.matches.length+' matches'})}</p>:null}
              <RichTextEditor
                label={t({ it: 'Intro', en: 'Intro' })}
                value={exportIntro}
                onChange={setExportIntro}
                placeholder={t({
                  it: 'Scrivi l\'intro del post...',
                  en: 'Write the post intro...',
                })}
                hint={t({
                  it: 'Usa la barra formato per grassetto, corsivo, barrato, a capo ed elenchi.',
                  en: 'Use the format toolbar for bold, italic, strike, line breaks, and bullet lists.',
                })}
                minRows={4}
              />
            </CardContent>
            <div className="shrink-0 border-t border-border/70 bg-card px-6 py-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeDayExportModal}
                  className="flex-1 border-border text-foreground"
                >
                  {t({ it: 'Annulla', en: 'Cancel' })}
                </Button>
                <Button
                  type="button"
                  disabled={!dayExport.ready || dayExport.matches.length===0}
                  onClick={() => void handleExportDayMatches()}
                  className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-700"
                >
                  {t({ it: 'Esporta', en: 'Export' })}
                </Button>
              </div>
            </div>
          </ModalCard>
        </ModalOverlay>
        );
}
