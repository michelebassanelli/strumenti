import { useEffect, useState, useMemo } from 'react';
import { Form, Input, Select, Button, Tabs, message, Table, DatePicker, Row, Col, Space, Card, InputNumber, ConfigProvider, Drawer, Popconfirm, Spin, Upload, Tag, Tooltip, Switch } from 'antd';
import { SaveOutlined, EyeOutlined, PlusOutlined, MinusOutlined, EditOutlined, DeleteOutlined, ArrowLeftOutlined, FilePdfOutlined, ToolOutlined, FileTextOutlined, UploadOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getStrumento, getStrumenti, saveStrumento, getDocumentContent, uploadDocument, deleteDocument, getRapportinoDetail } from '../api/strumenti';
import { generateRapportinoPdf } from '../pdf/rapportinoPdf';
import type { StrumentoAccessorio, ElencoStrumenti, SoftwareFirmware, Interventi, Documento, Configurazione, Contratto } from '../types';

interface Props {
  codice: string;
  onNavigate: (view: 'list' | 'detail' | 'back', codice?: string) => void;
}

interface FormValues {
  codice: string;
  codArticolo?: string | null;
  modello: string | null;
  tipologia: "Strumento" | "Accessorio";
  descrizione: string;
  famiglia: string;
  garanziaFornitore?: string | null;
  garanziaEmme3?: string | null;
  destinazione: string;
  regione?: string | null;
  contatto?: string | null;
  codiceProgetto: string;
  matricolaInterna: string;
  matricolaFornitore: string | null;
  installatoSuStrumento?: string | null;
  codiceCliente?: string | null;
  ragioneSocialeCliente?: string | null;
  codiceFornitore: string;
  ragioneSocialeFornitore: string;
  numeroCertificazione?: string | null;
  dataCertificazione: dayjs.Dayjs | null;
  dataScadenzaCertificazione: dayjs.Dayjs | null;
  note?: string | null;
  configurazione?: string | null;
  venditaTerzi?: boolean | null;
  fornitoreOriginario?: string | null;
  dismesso?: boolean | null;
  installazione: {
    nomeTecnico: string;
    data: dayjs.Dayjs | null;
    codRapportino: string;
  };
  contratto: {
    tipologia: string;
    dataStipula: dayjs.Dayjs | null;
    dataScadenza: dayjs.Dayjs | null;
    numeroInterventiTotali: number;
    numeroInterventiFatti: number;
    numeroInterventiDaFare: number;
  } | null;
}

const generateUploadedDocId = (fileName: string) => {
  return `uploaded-${Date.now()}-${fileName}`;
};

const StrumentoDetail = ({ codice, onNavigate }: Props) => {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<StrumentoAccessorio>();
  const tipologiaWatch = Form.useWatch('tipologia', form);
  const installatoSuWatch = Form.useWatch('installatoSuStrumento', form);
  const venditaTerziWatch = Form.useWatch('venditaTerzi', form);
  const dismessoWatch = Form.useWatch('dismesso', form);

  // States for Software & Firmware table and drawer
  const [softwareList, setSoftwareList] = useState<SoftwareFirmware[]>([]);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [drawerForm] = Form.useForm<SoftwareFirmware>();

  // State for Contracts History drawer
  const [contractsDrawerVisible, setContractsDrawerVisible] = useState(false);

  // State for Kit in uso collapse
  const [isKitOpen, setIsKitOpen] = useState(false);

  // States for Document Preview Drawer
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<Documento | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewContent, setPreviewContent] = useState<string | null>(null);

  // States for Documenti list
  const [documentiList, setDocumentiList] = useState<Documento[]>([]);
  const [uploadingDocType, setUploadingDocType] = useState<Documento['tipo'] | null>(null);
  const [hasInitializedForm, setHasInitializedForm] = useState(false);
  const [loadingPdfId, setLoadingPdfId] = useState<string | null>(null);

  const handlePrintRapportino = async (codRapportino: string) => {
    if (!codRapportino) return;
    setLoadingPdfId(codRapportino);
    try {
      const detail = await getRapportinoDetail(codRapportino);
      console.log(detail)
      await generateRapportinoPdf(detail);
    } catch (error) {
      console.error("Errore durante il recupero del rapportino:", error);
      message.error("Impossibile recuperare il rapportino per la stampa.");
    } finally {
      setLoadingPdfId(null);
    }
  };

  const PREFIX_MAP: Record<Documento['tipo'], string> = {
    manuale: 'MANU',
    scheda_tecnica: 'STEC',
    file_tecnici: 'FTEC',
    configurazioni: 'CONF',
    altra_documentazione: 'DGEN',
  };

  const getPrefixedFileName = (fileName: string, tipo: Documento['tipo']): string => {
    const prefix = PREFIX_MAP[tipo];
    if (!prefix) return fileName;
    if (fileName.startsWith(prefix)) {
      return fileName;
    }
    return `${prefix}_${fileName}`;
  };

  const [prevCodice, setPrevCodice] = useState(codice);
  if (codice !== prevCodice) {
    setPrevCodice(codice);
    setHasInitializedForm(false);
  }

  const handlePreviewDocument = async (doc: Documento) => {
    setPreviewDoc(doc);
    setPreviewVisible(true);
    setPreviewLoading(true);
    setPreviewContent(null);
    try {
      const result = await getDocumentContent(codice, doc.nome, doc.id);
      if (typeof result === "string") {
        setPreviewContent(result);
      } else if (result instanceof Blob) {
        const text = await result.text();
        setPreviewContent(text);
      } else {
        setPreviewContent(JSON.stringify(result, null, 2));
      }
    } catch (error) {
      console.error("Errore nel recupero del documento:", error);
      message.error("Errore nel recupero del documento.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleUploadDocument = async (file: File, tipo: Documento['tipo']) => {
    if (!strumento) return;
    setUploadingDocType(tipo);
    try {
      const targetName = getPrefixedFileName(file.name, tipo);
      const fileToUpload = targetName !== file.name
        ? new File([file], targetName, { type: file.type })
        : file;

      const fileName = await uploadDocument(codice, fileToUpload);
      const newDoc: Documento = {
        id: generateUploadedDocId(fileName),
        nome: fileName,
        tipo: tipo
      };

      if (documentiList.some(d => d.nome === fileName && d.tipo === tipo)) {
        message.warning(`Il file ${fileName} è già presente in questa sezione.`);
        return;
      }

      const updatedDocs = [...documentiList, newDoc];
      const payload: StrumentoAccessorio = {
        ...strumento,
        documenti: updatedDocs
      };

      await saveStrumento(payload);

      queryClient.setQueryData(['strumento', codice], payload);
      setDocumentiList(updatedDocs);

      message.success(`File ${fileName} caricato e salvato con successo.`);
    } catch (error) {
      console.error("Errore durante il caricamento o salvataggio del file:", error);
      message.error("Errore durante il caricamento o salvataggio del file.");
    } finally {
      setUploadingDocType(null);
    }
  };

  const handleDeleteDocument = async (id: string, name: string) => {
    if (!strumento) return;
    try {
      await deleteDocument(codice, name);
      const updatedDocs = documentiList.filter(d => d.id !== id);

      const payload: StrumentoAccessorio = {
        ...strumento,
        documenti: updatedDocs
      };

      await saveStrumento(payload);

      queryClient.setQueryData(['strumento', codice], payload);
      setDocumentiList(updatedDocs);

      message.success("Documento rimosso e salvato con successo.");
    } catch (error) {
      console.error("Errore durante l'eliminazione del documento:", error);
      message.error("Errore durante l'eliminazione del documento.");
    }
  };

  // States for Configurazione management
  const [configurazioniList, setConfigurazioniList] = useState<Configurazione[]>([]);
  const [configDrawerVisible, setConfigDrawerVisible] = useState(false);
  const [editingConfigId, setEditingConfigId] = useState<string | null>(null);
  const [configForm] = Form.useForm();
  const [configFiles, setConfigFiles] = useState<string[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);


  const handleAddConfigurazione = () => {
    setEditingConfigId(null);
    configForm.resetFields();
    configForm.setFieldsValue({ data: dayjs() });
    setConfigFiles([]);
    setConfigDrawerVisible(true);
  };

  const handleEditConfigurazione = (record: Configurazione) => {
    setEditingConfigId(record.id);
    configForm.setFieldsValue({
      data: record.data ? dayjs(record.data) : null,
      riepilogo: record.riepilogo,
    });
    setConfigFiles(record.nomeFile || []);
    setConfigDrawerVisible(true);
  };

  const handleDeleteConfigurazione = (id: string) => {
    const configToDelete = configurazioniList.find(c => c.id === id);
    if (configToDelete && configToDelete.nomeFile) {
      setDocumentiList(prev => prev.filter(d => !configToDelete.nomeFile.includes(d.id)));
    }
    setConfigurazioniList(prev => prev.filter(c => c.id !== id));
    message.success('Configurazione rimossa con successo!');
  };


  const onConfigDrawerSave = async () => {
    try {
      const values = await configForm.validateFields();
      const formattedData = values.data ? (values.data as unknown as dayjs.Dayjs).format('YYYY-MM-DD') : '';

      const newConfig: Configurazione = {
        id: editingConfigId || `config-${Date.now()}`,
        data: formattedData,
        riepilogo: values.riepilogo,
        nomeFile: configFiles,
      };

      // Rimuoviamo i vecchi file di questa configurazione dall'elenco generale dei documenti
      if (editingConfigId) {
        const oldConfig = configurazioniList.find(c => c.id === editingConfigId);
        if (oldConfig && oldConfig.nomeFile) {
          setDocumentiList(prev => prev.filter(d => !oldConfig.nomeFile.includes(d.id)));
        }
      }

      // Aggiungiamo i file correnti come documenti del tipo "configurazioni"
      const newDocs: Documento[] = configFiles.map(file => ({
        id: file,
        nome: file,
        tipo: 'configurazioni'
      }));

      setDocumentiList(prev => {
        const filtered = prev.filter(d => !configFiles.includes(d.id));
        return [...filtered, ...newDocs];
      });

      if (editingConfigId) {
        // Edit mode
        setConfigurazioniList(prev => prev.map(c => c.id === editingConfigId ? newConfig : c));
        message.success('Configurazione modificata con successo!');
      } else {
        // Add mode
        setConfigurazioniList(prev => [...prev, newConfig]);
        message.success('Configurazione aggiunta con successo!');
      }
      setConfigDrawerVisible(false);
    } catch {
      message.error('Controlla i campi obbligatori del form.');
    }
  };

  const handleUploadFile = async (file: File) => {
    setUploadingFile(true);
    try {
      const targetName = getPrefixedFileName(file.name, 'configurazioni');
      const fileToUpload = targetName !== file.name
        ? new File([file], targetName, { type: file.type })
        : file;
      const fileName = await uploadDocument(codice, fileToUpload);
      setConfigFiles(prev => [...prev, fileName]);

      // Aggiungiamo immediatamente il documento alla lista generale del tipo "configurazioni"
      const newDoc: Documento = {
        id: fileName,
        nome: fileName,
        tipo: 'configurazioni'
      };
      setDocumentiList(prev => {
        if (prev.some(d => d.id === fileName)) return prev;
        return [...prev, newDoc];
      });

      message.success(`File ${fileName} caricato con successo.`);
    } catch (error) {
      console.error("Errore durante il caricamento del file:", error);
      message.error("Errore durante il caricamento del file.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDeleteConfigFile = async (fileName: string) => {
    try {
      await deleteDocument(codice, fileName);
      setConfigFiles(prev => prev.filter(f => f !== fileName));

      // Rimuoviamo immediatamente il documento dalla lista generale
      setDocumentiList(prev => prev.filter(d => d.id !== fileName));

      message.success(`File ${fileName} eliminato con successo.`);
    } catch (error) {
      console.error("Errore durante l'eliminazione del file:", error);
      message.error("Errore durante l'eliminazione del file.");
    }
  };


  const truncateText = (text: string, maxLength: number) => {
    if (!text) return '';
    return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
  };



  const configurazioniColumns = [
    {
      title: 'Action',
      key: 'action',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, record: Configurazione) => (
        <Space size="small">
          <Button
            className="btn-action-view"
            icon={<EditOutlined />}
            onClick={() => handleEditConfigurazione(record)}
          />
          <Popconfirm
            title="Sei sicuro di voler eliminare questa configurazione?"
            onConfirm={() => handleDeleteConfigurazione(record.id)}
            okText="Sì"
            cancelText="No"
          >
            <Button
              className="btn-action-delete"
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      )
    },
    {
      title: 'Data',
      dataIndex: 'data',
      key: 'data',
      render: (data: string) => data ? dayjs(data).format('DD/MM/YYYY') : '-',
      width: 120,
    },
    {
      title: 'Riepilogo',
      dataIndex: 'riepilogo',
      key: 'riepilogo',
      render: (text: string) => (
        <Tooltip title={text}>
          <span style={{ cursor: 'help' }}>{truncateText(text, 60)}</span>
        </Tooltip>
      )
    },
    {
      title: 'File',
      dataIndex: 'nomeFile',
      key: 'nomeFile',
      render: (files: string[]) => (
        <ul style={{ paddingLeft: '16px', margin: 0, listStyleType: 'disc' }}>
          {(files || []).map((file, idx) => (
            <li key={idx}>
              <span
                onClick={() => handlePreviewDocument({ id: file, nome: file, tipo: 'altra_documentazione' })}
                style={{
                  color: '#1677ff',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#40a9ff';
                  e.currentTarget.style.textDecoration = 'underline';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#1677ff';
                  e.currentTarget.style.textDecoration = 'none';
                }}
              >
                <EyeOutlined style={{ fontSize: '11px' }} />
                {file}
              </span>
            </li>
          ))}
        </ul>
      )
    }
  ];

  // Fetch strumento details
  const { data: strumento, isLoading } = useQuery({
    queryKey: ['strumento', codice],
    queryFn: () => getStrumento(codice!),
    enabled: !!codice,
  });

  // NOTA / WORKAROUND ANOMALIA BACKEND:
  // Nel caso in cui l'API del dettaglio `/api/StrumentiM3/strumento/{codice}` restituisca
  // `installatoSuStrumento: null` (anomalia presente su alcuni accessori come il 2098),
  // verifichiamo se il valore corretto è presente nella cache dell'elenco strumenti.
  const cachedElencoItem = useMemo(() => {
    const queries = queryClient.getQueriesData<ElencoStrumenti[]>({ queryKey: ['strumenti'] });
    for (const [, list] of queries) {
      if (Array.isArray(list)) {
        const found = list.find((item) => String(item.codice).trim() === String(codice).trim());
        if (found) return found;
      }
    }
    return null;
  }, [queryClient, codice]);

  // Determina se l'elemento è un Accessorio o uno Strumento:
  // - se selezionato nel form 'Accessorio' o 'Strumento'
  // - oppure Boolean(installatoSuStrumento) (ha un codice genitore valido, es. "2093")
  // - oppure isAccessorio === true
  // - altrimenti è uno Strumento
  const effectiveInstallatoSu =
    strumento?.installatoSuStrumento ||
    cachedElencoItem?.installatoSuStrumento ||
    null;

  const installatoSu = installatoSuWatch !== undefined ? installatoSuWatch : effectiveInstallatoSu;
  const hasParent = Boolean(installatoSu && String(installatoSu).trim() !== '' && String(installatoSu).trim() !== '0');

  const isAccessorio = Boolean(
    tipologiaWatch === 'Accessorio' ||
    (tipologiaWatch !== 'Strumento' && (
      hasParent ||
      strumento?.isAccessorio === true ||
      cachedElencoItem?.isAccessorio === true ||
      (strumento?.tipologia && String(strumento.tipologia).toLowerCase() === 'accessorio')
    ))
  );

  const isVenditaTerzi = Boolean(
    venditaTerziWatch !== undefined ? venditaTerziWatch : strumento?.venditaTerzi
  );

  const isDismesso = Boolean(
    dismessoWatch !== undefined ? dismessoWatch : strumento?.dismesso
  );

  // Fetch accessori associated with this strumento
  const { data: accessori, isLoading: isLoadingAccessori } = useQuery({
    queryKey: ['strumenti', 'accessori', codice],
    queryFn: async () => {
      const data = await getStrumenti({
        cliente: '',
        destinazione: '',
        dataInstallazioneDa: null,
        dataInstallazioneA: null,
        dataAssistenzaDa: null,
        dataAssistenzaA: null,
        dataManutenzioneDa: null,
        dataManutenzioneA: null,
        codiceStrumento: '',
        descrizione: '',
        famiglia: '',
        codiceProgetto: '',
        isAccessorio: true,
        installatoSuStrumento: String(codice),
      });
      return (data || []).filter(
        (acc) =>
          acc.installatoSuStrumento &&
          String(acc.installatoSuStrumento).trim() === String(codice).trim()
      );
    },
    enabled: !!codice && !isAccessorio && !!strumento,
  });

  // Fetch parent instrument details if it is an accessory and is installed on an instrument
  const parentCodice = hasParent ? String(installatoSu).trim() : '';
  const { data: parentStrumento, isLoading: isLoadingParent } = useQuery({
    queryKey: ['strumento', parentCodice],
    queryFn: () => getStrumento(parentCodice),
    enabled: isAccessorio && !!parentCodice,
  });



  // Update form values when data is loaded
  useEffect(() => {
    if (strumento) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSoftwareList(strumento.softwareFirmwareStrum || []);
      setConfigurazioniList(strumento.configurazioni || []);

      // Carica sia i documenti generali che i file delle configurazioni nel documentiList
      const initialDocs = [...(strumento.documenti || [])];
      if (strumento.configurazioni) {
        strumento.configurazioni.forEach(config => {
          if (config.nomeFile) {
            config.nomeFile.forEach(file => {
              if (!initialDocs.some(d => d.id === file)) {
                initialDocs.push({
                  id: file,
                  nome: file,
                  tipo: 'configurazioni'
                });
              }
            });
          }
        });
      }
      setDocumentiList(initialDocs);

      if (!hasInitializedForm) {
        setHasInitializedForm(true);

        // NOTA: Se l'API di dettaglio ha installatoSuStrumento nullo ma l'elenco ha il valore (es. "2093"),
        // popoliamo il form con il valore dell'elenco per visualizzare e consentire il salvataggio corretto.
        const parentFromList = cachedElencoItem?.installatoSuStrumento || null;
        const finalInstallatoSu = strumento.installatoSuStrumento || parentFromList;

        const calculatedTipologia: 'Strumento' | 'Accessorio' = (
          (finalInstallatoSu && String(finalInstallatoSu).trim() !== '' && String(finalInstallatoSu).trim() !== '0') ||
          strumento.isAccessorio === true ||
          (cachedElencoItem?.isAccessorio === true) ||
          (strumento.tipologia && String(strumento.tipologia).toLowerCase() === 'accessorio')
        ) ? 'Accessorio' : 'Strumento';

        // Find the contract with the highest dataStipula (the last one)
        const ultimoContratto = strumento.contratti && strumento.contratti.length > 0
          ? [...strumento.contratti].sort((a, b) => b.dataStipula.localeCompare(a.dataStipula))[0]
          : null;

        // Parse dates for Form
        const formValues = {
          ...strumento,
          installatoSuStrumento: finalInstallatoSu,
          tipologia: calculatedTipologia,
          codArticolo: strumento.codArticolo || '',
          garanziaFornitore: strumento.garanziaFornitore ?? '',
          garanziaEmme3: strumento.garanziaEmme3 ?? '',
          venditaTerzi: Boolean(strumento.venditaTerzi),
          fornitoreOriginario: strumento.fornitoreOriginario || '',
          dismesso: Boolean(strumento.dismesso),
          dataCertificazione: strumento.dataCertificazione ? dayjs(strumento.dataCertificazione) : null,
          dataScadenzaCertificazione: strumento.dataScadenzaCertificazione ? dayjs(strumento.dataScadenzaCertificazione) : null,
          installazione: {
            ...strumento.installazione,
            data: strumento.installazione?.data ? dayjs(strumento.installazione.data) : null,
          },
          contratto: ultimoContratto ? {
            ...ultimoContratto,
            dataStipula: ultimoContratto.dataStipula ? dayjs(ultimoContratto.dataStipula) : null,
            dataScadenza: ultimoContratto.dataScadenza ? dayjs(ultimoContratto.dataScadenza) : null,
          } : null
        };
        // @ts-expect-error - I campi data nel form sono gestiti come oggetti Dayjs e non come stringhe
        form.setFieldsValue(formValues);
      }

      // Sincronizza sempre codArticolo se presente nello strumento
      if (strumento.codArticolo && form.getFieldValue('codArticolo') !== strumento.codArticolo) {
        form.setFieldValue('codArticolo', strumento.codArticolo);
      }
    }
  }, [strumento, form, hasInitializedForm, cachedElencoItem]);

  const mutation = useMutation({
    mutationFn: saveStrumento,
    onSuccess: () => {
      message.success('Strumento salvato con successo!');
      queryClient.invalidateQueries({ queryKey: ['strumento', codice] });
      queryClient.invalidateQueries({ queryKey: ['strumenti'] });
    },
    onError: () => {
      message.error('Errore durante il salvataggio.');
    }
  });

  const onSave = async () => {
    if (!strumento) return;
    try {
      const values = await form.validateFields() as unknown as FormValues;
      // Find original latest contract to identify which one is being updated
      const ultimoContratto = strumento.contratti && strumento.contratti.length > 0
        ? [...strumento.contratti].sort((a, b) => b.dataStipula.localeCompare(a.dataStipula))[0]
        : null;

      // Format date for the current edited contract, preserving existing contract properties (like kits)
      const formattedContratto: Contratto = {
        ...(ultimoContratto || {}),
        tipologia: values.contratto?.tipologia || '',
        dataStipula: values.contratto?.dataStipula ? values.contratto.dataStipula.format('YYYY-MM-DD') : '',
        dataScadenza: values.contratto?.dataScadenza ? values.contratto.dataScadenza.format('YYYY-MM-DD') : '',
        numeroInterventiTotali: values.contratto?.numeroInterventiTotali ?? 0,
        numeroInterventiFatti: values.contratto?.numeroInterventiFatti ?? 0,
        numeroInterventiDaFare: values.contratto?.numeroInterventiDaFare ?? 0,
      };
      const updatedContratti = [...(strumento.contratti || [])];
      if (ultimoContratto) {
        const idx = updatedContratti.findIndex(c => c.dataStipula === ultimoContratto.dataStipula);
        if (idx !== -1) {
          updatedContratti[idx] = formattedContratto;
        } else {
          updatedContratti.push(formattedContratto);
        }
      } else if (values.contratto) {
        const haValori = values.contratto.tipologia || values.contratto.dataStipula || values.contratto.dataScadenza;
        if (haValori) {
          updatedContratti.push(formattedContratto);
        }
      }

      const otherValues: Omit<FormValues, 'contratto'> & { contratto?: unknown } = { ...values };
      delete otherValues.contratto;

      // Format dates back to string
      const payload: StrumentoAccessorio = {
        ...strumento,
        ...otherValues,
        codice: strumento.codice,
        garanziaFornitore: otherValues.garanziaFornitore ? String(otherValues.garanziaFornitore).trim() : null,
        garanziaEmme3: otherValues.garanziaEmme3 ? String(otherValues.garanziaEmme3).trim() : null,
        softwareFirmwareStrum: softwareList,
        configurazioni: configurazioniList,
        documenti: documentiList,
        dataCertificazione: otherValues.dataCertificazione ? otherValues.dataCertificazione.format('YYYY-MM-DD') : null,
        dataScadenzaCertificazione: otherValues.dataScadenzaCertificazione ? otherValues.dataScadenzaCertificazione.format('YYYY-MM-DD') : null,
        installazione: {
          ...otherValues.installazione,
          data: otherValues.installazione?.data ? otherValues.installazione.data.format('YYYY-MM-DD') : '',
        },
        contratti: updatedContratti,
        venditaTerzi: Boolean(otherValues.venditaTerzi),
        fornitoreOriginario: otherValues.venditaTerzi ? (otherValues.fornitoreOriginario ? String(otherValues.fornitoreOriginario).trim() : null) : null,
        dismesso: Boolean(otherValues.dismesso),
      };

      mutation.mutate(payload);
    } catch {
      message.error('Controlla i campi obbligatori.');
    }
  };

  const handleEditSoftware = (index: number) => {
    const item = softwareList[index];
    setEditingIndex(index);
    drawerForm.setFieldsValue({
      ...item,
      // @ts-expect-error - I campi data nel form sono gestiti come oggetti Dayjs e non come stringhe
      dataInstallazione: item.dataInstallazione ? dayjs(item.dataInstallazione) : null,
      // @ts-expect-error - I campi data nel form sono gestiti come oggetti Dayjs e non come stringhe
      dataAggiornamento: item.dataAggiornamento ? dayjs(item.dataAggiornamento) : null,
    });
    setDrawerVisible(true);
  };

  const handleDeleteSoftware = (index: number) => {
    const updated = softwareList.filter((_, i) => i !== index);
    setSoftwareList(updated);
    message.success('Elemento eliminato con successo!');
  };

  const handleAddSoftware = () => {
    setEditingIndex(null);
    drawerForm.resetFields();
    setDrawerVisible(true);
  };

  const onDrawerSave = async () => {
    try {
      const values = await drawerForm.validateFields();

      const payload: SoftwareFirmware = {
        ...values,
        dataInstallazione: values.dataInstallazione ? (values.dataInstallazione as unknown as dayjs.Dayjs).format('YYYY-MM-DD') : '',
        dataAggiornamento: values.dataAggiornamento ? (values.dataAggiornamento as unknown as dayjs.Dayjs).format('YYYY-MM-DD') : '',
      };

      if (editingIndex !== null) {
        // Edit mode
        const updated = [...softwareList];
        updated[editingIndex] = payload;
        setSoftwareList(updated);
        message.success('Elemento modificato con successo!');
      } else {
        // Add mode
        setSoftwareList([...softwareList, payload]);
        message.success('Elemento aggiunto con successo!');
      }
      setDrawerVisible(false);
    } catch {
      message.error('Controlla i campi obbligatori del form.');
    }
  };

  const softwareColumns = [
    {
      title: 'Action',
      key: 'action',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, _record: SoftwareFirmware, index: number) => (
        <Space size="small">
          <Button
            className="btn-action-view"
            icon={<EditOutlined />}
            onClick={() => handleEditSoftware(index)}
          />
          <Popconfirm
            title="Sei sicuro di voler eliminare questo elemento?"
            onConfirm={() => handleDeleteSoftware(index)}
            okText="Sì"
            cancelText="No"
          >
            <Button
              className="btn-action-delete"
              icon={<DeleteOutlined />}
            />
          </Popconfirm>
        </Space>
      )
    },
    {
      title: 'Tipo',
      dataIndex: 'tipo',
      key: 'tipo',
      render: (tipo: string) => tipo === 'software' ? 'Software' : 'Firmware',
      width: 110,
    },
    {
      title: 'Nome',
      dataIndex: 'nome',
      key: 'nome',
    },
    {
      title: 'Installato',
      dataIndex: 'installato',
      key: 'installato',
      width: 100,
    },
    {
      title: 'Aggiornato',
      dataIndex: 'aggiornato',
      key: 'aggiornato',
      width: 100,
    },
    {
      title: 'Data Installazione',
      dataIndex: 'dataInstallazione',
      key: 'dataInstallazione',
      render: (data: string) => data ? dayjs(data).format('DD/MM/YYYY') : '-',
      width: 150,
    },
    {
      title: 'Data Aggiornamento',
      dataIndex: 'dataAggiornamento',
      key: 'dataAggiornamento',
      render: (data: string) => data ? dayjs(data).format('DD/MM/YYYY') : '-',
      width: 150,
    },
    {
      title: 'Desc. Aggiornamento',
      dataIndex: 'descrizioneAggiornamento',
      key: 'descrizioneAggiornamento',
    },
    {
      title: 'Note',
      dataIndex: 'note',
      key: 'note',
    }
  ];

  const renderDocumentiSection = (title = "Documenti dello strumento") => {
    const docs = documentiList || [];
    const manuali = docs.filter(d => d.tipo === 'manuale');
    const schedeTecniche = docs.filter(d => d.tipo === 'scheda_tecnica');
    const fileTecnici = docs.filter(d => d.tipo === 'file_tecnici');
    const configurazioni = docs.filter(d => d.tipo === 'configurazioni');
    const altre = docs.filter(d => d.tipo === 'altra_documentazione');

    const categorie: { titolo: string; tipo: Documento['tipo']; docs: Documento[]; count: number }[] = [
      { titolo: 'Manuale', tipo: 'manuale', docs: manuali, count: manuali.length },
      { titolo: 'Scheda Tecnica', tipo: 'scheda_tecnica', docs: schedeTecniche, count: schedeTecniche.length },
      { titolo: 'File Tecnici', tipo: 'file_tecnici', docs: fileTecnici, count: fileTecnici.length },
      { titolo: 'Configurazioni', tipo: 'configurazioni', docs: configurazioni, count: configurazioni.length },
      { titolo: 'Altra Documentazione', tipo: 'altra_documentazione', docs: altre, count: altre.length },
    ];

    // Sort descending by count
    categorie.sort((a, b) => b.count - a.count);

    return (
      <Col xs={24}>
        <div className="detail-section-title">{title}</div>
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          {categorie.map(cat => (
            <Col xs={24} sm={12} md={8} key={cat.tipo}>
              <Card
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{cat.titolo}</span>
                    <span style={{
                      background: '#fafafa',
                      border: '1px solid #d9d9d9',
                      borderRadius: '10px',
                      padding: '0 8px',
                      fontSize: '12px',
                      fontWeight: 'normal',
                      color: '#595959',
                      marginLeft: '8px'
                    }}>
                      {cat.count} {cat.count === 1 ? 'doc' : 'docs'}
                    </span>
                  </div>
                }
                extra={
                  <Upload
                    beforeUpload={(file) => {
                      handleUploadDocument(file, cat.tipo);
                      return false;
                    }}
                    showUploadList={false}
                    disabled={uploadingDocType !== null}
                  >
                    <Button
                      className="btn-add-orange"
                      icon={uploadingDocType === cat.tipo ? <Spin size="small" style={{ color: '#fff' }} /> : <PlusOutlined style={{ stroke: 'currentColor', strokeWidth: 50 }} />}
                      size="small"
                      title={`Aggiungi ${cat.titolo}`}
                      disabled={uploadingDocType !== null}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginLeft: '12px'
                      }}
                    />
                  </Upload>
                }
                size="small"
                style={{ height: '100%', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}
              >
                {cat.docs.length === 0 ? (
                  <span style={{ color: '#8c8c8c', fontStyle: 'italic', fontSize: '13px' }}>Nessun documento inserito</span>
                ) : (
                  <ul style={{ paddingLeft: '16px', margin: 0, fontSize: '13px', listStyleType: 'disc' }}>
                    {cat.docs.map(doc => (
                      <li key={doc.id} style={{ marginBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span
                            onClick={() => handlePreviewDocument(doc)}
                            style={{
                              color: '#1677ff',
                              fontWeight: 500,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              transition: 'color 0.3s',
                              textOverflow: 'ellipsis',
                              overflow: 'hidden',
                              whiteSpace: 'nowrap',
                              flex: 1
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#40a9ff';
                              e.currentTarget.style.textDecoration = 'underline';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#1677ff';
                              e.currentTarget.style.textDecoration = 'none';
                            }}
                          >
                            <EyeOutlined style={{ fontSize: '13px', flexShrink: 0 }} />
                            <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              {doc.nome}
                            </span>
                          </span>
                          <Popconfirm
                            title="Sei sicuro di voler eliminare questo documento?"
                            onConfirm={() => handleDeleteDocument(doc.id, doc.nome)}
                            okText="Sì"
                            cancelText="No"
                            placement="topRight"
                          >
                            <Button
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                              size="small"
                              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            />
                          </Popconfirm>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Col>
          ))}
        </Row>
      </Col>
    );
  };

  if (isLoading) {
    return <div>Caricamento...</div>;
  }

  if (!strumento) {
    return <div>Strumento non trovato.</div>;
  }

  const interventiColumns = [
    {
      title: 'Action',
      key: 'action',
      width: 100,
      align: 'center' as const,
      render: (_: unknown, record: Interventi) => (
        <Space size="small">
          {record.codRapportino ? (
            <Button
              className="btn-action-view"
              icon={<FilePdfOutlined />}
              loading={loadingPdfId === record.codRapportino}
              onClick={() => handlePrintRapportino(record.codRapportino!)}
            />
          ) : null}
          {(record.tipologia === 'assistenza' || record.tipologia === 'manutenzione') && (
            <Button
              className="btn-action-view"
              icon={<ToolOutlined />}
              onClick={() => {
                // Predisposto per mostrare l'elenco dei ricambi
              }}
            />
          )}
        </Space>
      )
    },
    { title: 'Tipologia', dataIndex: 'tipologia', key: 'tipologia' },
    { title: 'Data Intervento', dataIndex: 'dataIntervento', key: 'dataIntervento', render: (t: string) => dayjs(t).format('DD/MM/YYYY') },
    { title: 'Tecnico', dataIndex: 'nomeTecnico', key: 'nomeTecnico' },
    { title: 'Problematica', dataIndex: 'problematica', key: 'problematica' },
    { title: 'Ore Totali', dataIndex: 'oreTotali', key: 'oreTotali' },
    { title: 'Cod Rapportino', dataIndex: 'codRapportino', key: 'codRapportino' },
    { title: 'Cod Progetto', dataIndex: 'codProgetto', key: 'codProgetto' },
  ];

  const interventiInstallazioneColumns = [
    ...interventiColumns.filter(col => col.key !== 'problematica'),
    {
      title: 'Cod Progetto Installazione',
      dataIndex: 'codProgettoInstallazione',
      key: 'codProgettoInstallazione',
      render: (val?: string | null) => val || '-'
    }
  ];

  const interventiAssistenzaColumns = [
    ...interventiColumns,
    {
      title: 'Nr Ticket',
      dataIndex: 'nrTicket',
      key: 'nrTicket',
      render: (val?: string | null) => val || '-'
    }
  ];

  const interventiManutenzioneColumns = [
    ...interventiColumns.filter(col => col.key !== 'codRapportino' && col.key !== 'problematica')
  ];

  const contrattoHistoryColumns = [
    { title: 'Tipologia', dataIndex: 'tipologia', key: 'tipologia' },
    {
      title: 'Data Stipula',
      dataIndex: 'dataStipula',
      key: 'dataStipula',
      render: (d: string) => d ? dayjs(d).format('DD/MM/YYYY') : '-'
    },
    {
      title: 'Data Scadenza',
      dataIndex: 'dataScadenza',
      key: 'dataScadenza',
      render: (d: string) => d ? dayjs(d).format('DD/MM/YYYY') : '-'
    },
    { title: 'Interventi Totali', dataIndex: 'numeroInterventiTotali', key: 'numeroInterventiTotali' },
    { title: 'Interventi Fatti', dataIndex: 'numeroInterventiFatti', key: 'numeroInterventiFatti' },
    { title: 'Interventi Da Fare', dataIndex: 'numeroInterventiDaFare', key: 'numeroInterventiDaFare' },
    {
      title: 'Kit Associati',
      key: 'kits',
      render: (_: unknown, record: Contratto) => {
        const count = record.kits?.length || 0;
        return count > 0 ? (
          <Tag color="cyan" style={{ fontWeight: 'bold' }}>
            {count} Kit
          </Tag>
        ) : (
          <span style={{ color: '#bfbfbf', fontSize: '12px' }}>-</span>
        );
      }
    }
  ];

  const accessoriColumns = [
    {
      title: 'Action',
      key: 'azioni',
      width: 70,
      align: 'center' as const,
      render: (_: unknown, record: ElencoStrumenti) => (
        <Button
          className="btn-action-view"
          icon={<EyeOutlined />}
          onClick={() => onNavigate('detail', record.codice)}
        />
      )
    },
    { title: 'Accessorio', dataIndex: 'codice', key: 'codice' },
    {
      title: 'Codice Articolo',
      dataIndex: 'codArticolo',
      key: 'codArticolo',
      render: (text: string) => text ? text.trim() : '-'
    },
    { title: 'Modello', dataIndex: 'modello', key: 'modello' },
    { title: 'Descrizione', dataIndex: 'descrizione', key: 'descrizione' },
    {
      title: 'Data Collegamento',
      dataIndex: 'dataCollegamento',
      key: 'dataCollegamento',
      render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
    },
  ];

  const strumentoCollegatoColumns = [
    {
      title: 'Action',
      key: 'azioni',
      width: 70,
      align: 'center' as const,
      render: (_: unknown, record: StrumentoAccessorio) => (
        <Button
          className="btn-action-view"
          icon={<EyeOutlined />}
          onClick={() => onNavigate('detail', record.codice)}
        />
      )
    },
    {
      title: 'Strumento',
      dataIndex: 'codice',
      key: 'codice',
      render: (text: string) => text
    },
    {
      title: 'Codice Articolo',
      dataIndex: 'codArticolo',
      key: 'codArticolo',
      render: (text: string) => text ? text.trim() : '-'
    },
    { title: 'Modello', dataIndex: 'modello', key: 'modello' },
    { title: 'Descrizione', dataIndex: 'descrizione', key: 'descrizione' },
    {
      title: 'Data Collegamento',
      key: 'dataCollegamento',
      render: () => strumento?.dataCollegamento ? dayjs(strumento.dataCollegamento).format('DD/MM/YYYY') : '-'
    },
  ];


  return (
    <div className="premium-card">
      <div className="page-header" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: '24px' }}>
        <Space size="middle" style={{ flexShrink: 0 }}>
          <Button
            className="btn-salva-strumento"
            icon={<SaveOutlined />}
            onClick={onSave}
            loading={mutation.isPending}
          >
            Salva Strumento
          </Button>
          <Button
            className="btn-torna-elenco"
            icon={<ArrowLeftOutlined />}
            onClick={() => onNavigate('list')}
          >
            Torna Indietro
          </Button>
        </Space>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px', flex: 1 }}>
          <h2 className="page-title" style={{ margin: 0, lineHeight: 1.4 }}>
            Dettaglio {isAccessorio ? 'Accessorio' : 'Strumento'}: {strumento?.matricolaFornitore || ''} - {strumento?.modello || strumento?.descrizione || ''}
          </h2>
          {isDismesso && (
            <Tag color="error" style={{ fontSize: '13px', padding: '2px 8px', flexShrink: 0 }}>
              DISMESSO
            </Tag>
          )}
        </div>
      </div>

      <Form form={form} layout="vertical">
        <ConfigProvider
          theme={{
            token: {
              zIndexPopupBase: 2500,
            },
            components: {
              Tabs: {
                cardBg: '#fafafa',
                itemSelectedColor: '#1677ff',
                itemActiveColor: '#0958d9',
                horizontalItemPadding: '12px 20px',
              },
            },
          }}
        >
          <Tabs
            defaultActiveKey="1"
            type="card"
            tabBarStyle={{ marginBottom: 16 }}
            className="rapportino-tabs"
            items={[
              {
                key: '1',
                label: 'Scheda Generale',
                children: (
                  <Row gutter={[24, 24]}>
                    {/* Dati Strutturali */}
                    <Col xs={24}>
                      <div className="tab-main-title">Scheda Generale</div>
                    </Col>
                    <Col xs={24}>
                      <div className="detail-section-title">1. Anagrafica di base</div>
                      <Row gutter={16}>
                        <Col span={6}><Form.Item name="tipologia" label="Tipologia"><Select><Select.Option value="Strumento">Strumento</Select.Option><Select.Option value="Accessorio">Accessorio</Select.Option></Select></Form.Item></Col>
                        <Col span={6}><Form.Item name="descrizione" label="Descrizione"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="modello" label="Modello Strumento"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="famiglia" label="Famiglia"><Input /></Form.Item></Col>
                        <Col span={6}>
                          <Form.Item
                            name="codArticolo"
                            label="Codice Articolo"
                            tooltip={strumento?.codice ? `Codice Strumento: ${strumento.codice}` : undefined}
                          >
                            <Input
                              readOnly
                              title={strumento?.codice ? `Codice Strumento: ${strumento.codice}` : undefined}
                              suffix={
                                strumento?.codice ? (
                                  <Tooltip title={`Codice Strumento: ${strumento.codice}`}>
                                    <InfoCircleOutlined style={{ color: '#1677ff', cursor: 'pointer' }} />
                                  </Tooltip>
                                ) : null
                              }
                            />
                          </Form.Item>
                        </Col>

                        <Col span={6}><Form.Item name="codiceProgetto" label="Codice Progetto"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="matricolaInterna" label="Matricola Interna"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="matricolaFornitore" label="Matricola Fornitore"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="garanziaFornitore" label="Garanzia Fornitore"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="garanziaEmme3" label="Garanzia Emme3"><Input /></Form.Item></Col>
                        {isAccessorio && (
                          <Col span={6}>
                            <Form.Item name="installatoSuStrumento" label="Installato Su Strumento (Codice)">
                              <Input placeholder="Es. STR-0001" />
                            </Form.Item>
                          </Col>
                        )}
                        <Col span={6}>
                          <Form.Item name="venditaTerzi" label="Vendita di Terzi" valuePropName="checked">
                            <Switch
                              checkedChildren="Sì"
                              unCheckedChildren="No"
                              onChange={(checked) => {
                                if (!checked) {
                                  form.setFieldValue('fornitoreOriginario', null);
                                }
                              }}
                            />
                          </Form.Item>
                        </Col>
                        {isVenditaTerzi && (
                          <Col span={6}>
                            <Form.Item
                              name="fornitoreOriginario"
                              label="Fornitore Originario"
                              rules={[{ required: true, message: 'Il Fornitore Originario è obbligatorio se vendita di terzi è attivo', whitespace: true }]}
                            >
                              <Input placeholder="Es. Fornitore ABC" />
                            </Form.Item>
                          </Col>
                        )}
                        <Col span={6}>
                          <Form.Item name="dismesso" label="Dismesso" valuePropName="checked">
                            <Switch
                              checkedChildren="Sì"
                              unCheckedChildren="No"
                            />
                          </Form.Item>
                        </Col>
                      </Row>
                    </Col>

                    {/* Dati Cliente e Fornitore */}
                    <Col xs={24}>
                      <div className="detail-section-title">2. Cliente & Fornitore</div>
                      <Row gutter={16}>
                        <Col span={6}><Form.Item name="codiceCliente" label="Codice Cliente"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="ragioneSocialeCliente" label="Ragione Sociale Cliente"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="destinazione" label="Destinazione"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="regione" label="Regione"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="contatto" label="Contatto"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="codiceFornitore" label="Codice Fornitore"><Input /></Form.Item></Col>
                        <Col span={6}><Form.Item name="ragioneSocialeFornitore" label="Ragione Sociale Fornitore"><Input /></Form.Item></Col>
                        <Col span={12}><Form.Item name="note" label="Note"><Input.TextArea rows={2} /></Form.Item></Col>
                      </Row>
                    </Col>

                    {/* Certificazioni, Note e Configurazione */}
                    <Col xs={24}>
                      <div className="detail-section-title">3. Certificazioni & Altro</div>
                      <Row gutter={16}>
                        <Col span={8}><Form.Item name="numeroCertificazione" label="Nr. Certificazione"><Input /></Form.Item></Col>
                        <Col span={8}><Form.Item name="dataCertificazione" label="Data Certificazione"><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /></Form.Item></Col>
                        <Col span={8}><Form.Item name="dataScadenzaCertificazione" label="Scadenza Certificazione"><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /></Form.Item></Col>
                        {/* <Col span={12}><Form.Item name="note" label="Note"><Input.TextArea rows={3} /></Form.Item></Col>
                        <Col span={12}><Form.Item name="configurazione" label="Configurazione"><Input.TextArea rows={3} /></Form.Item></Col> */}
                      </Row>
                    </Col>

                    {/* Sezione Documenti dello Strumento */}
                    {renderDocumentiSection("4. Documenti dello strumento")}

                    {/* Sezione 5. Configurazioni */}
                    <Col xs={24}>
                      <div className="detail-section-title">5. Configurazioni</div>
                      <Card
                        size="small"
                        style={{ marginBottom: 24, borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}
                        extra={
                          <Button
                            className="btn-add-orange"
                            icon={<PlusOutlined />}
                            onClick={handleAddConfigurazione}
                            size="small"
                          >
                            Aggiungi Configurazione
                          </Button>
                        }
                      >
                        <Table
                          dataSource={configurazioniList}
                          columns={configurazioniColumns}
                          rowKey="id"
                          pagination={false}
                          size="small"
                        />
                      </Card>
                    </Col>

                    {/* Tabelle annidate (Accessori, SW) */}
                    {!isAccessorio && (
                      <Col xs={24} lg={24}>
                        <Card title="Accessori Installati" size="small">
                          <Table
                            dataSource={accessori}
                            columns={accessoriColumns}
                            rowKey="codice"
                            pagination={false}
                            loading={isLoadingAccessori}
                            size="small"
                            locale={{
                              emptyText: 'Nessun accessorio installato su questo strumento'
                            }}
                          />
                        </Card>
                      </Col>
                    )}
                    {isAccessorio && (
                      <Col xs={24} lg={24}>
                        <Card title="Strumento Collegato" size="small">
                          <Table
                            dataSource={parentStrumento ? [parentStrumento] : []}
                            columns={strumentoCollegatoColumns}
                            rowKey="codice"
                            pagination={false}
                            loading={isLoadingParent}
                            size="small"
                            locale={{
                              emptyText: hasParent
                                ? `Strumento genitore con codice ${parentCodice} non trovato`
                                : 'Nessuno strumento collegato'
                            }}
                          />
                        </Card>
                      </Col>
                    )}
                    <Col xs={24} lg={24}>
                      <Card
                        title="Software & Firmware"
                        size="small"
                        extra={
                          <Button
                            className="btn-add-orange"
                            icon={<PlusOutlined />}
                            onClick={handleAddSoftware}
                            size="small"
                          >
                            Aggiungi Software/Firmware
                          </Button>
                        }
                      >
                        <Table
                          dataSource={softwareList}
                          columns={softwareColumns}
                          rowKey={(record, idx) => record.nome + '-' + idx}
                          pagination={false}
                          size="small"
                        />
                      </Card>
                    </Col>
                  </Row>
                )
              },
              {
                key: '2',
                label: 'Installazione',
                children: (
                  <Row gutter={[24, 16]}>
                    <Col span={24}>
                      <div className="tab-main-title">Installazione</div>
                    </Col>
                    <Col span={8}>
                      <Form.Item name={['installazione', 'nomeTecnico']} label="Nominativo Tecnico">
                        <Input />
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name={['installazione', 'data']} label="Data Installazione">
                        <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name={['installazione', 'codRapportino']} label="Codice Rapportino">
                        <Input />
                      </Form.Item>
                    </Col>

                    {/* Sezione Documenti dello Strumento */}
                    {renderDocumentiSection("Documenti dello strumento")}

                    <Col span={24}>
                      <div className="detail-section-title" style={{ marginTop: 16 }}>Interventi di Installazione</div>
                      <Table
                        dataSource={(strumento.interventi || []).filter(
                          i => i.tipologia === 'installazione' || i.tipologia === 'trasferimento'
                        )}
                        columns={interventiInstallazioneColumns}
                        rowKey="codRapportino"
                        size="small"
                      />
                    </Col>
                  </Row>
                )
              },
              {
                key: '3',
                label: 'Scheda Assistenze',
                children: (
                  <Row gutter={[24, 16]}>
                    <Col span={24}>
                      <div className="tab-main-title">Scheda Assistenze</div>
                    </Col>

                    {/* Sezione Documenti dello Strumento */}
                    {renderDocumentiSection("Documenti dello strumento")}

                    <Col span={24}>
                      <div className="detail-section-title" style={{ marginTop: 16 }}>Interventi di Assistenza</div>
                      <Table
                        dataSource={(strumento.interventi || []).filter(
                          i => i.tipologia === 'assistenza'
                        )}
                        columns={interventiAssistenzaColumns}
                        rowKey="codRapportino"
                      />
                    </Col>
                  </Row>
                )
              },
              {
                key: '4',
                label: 'Scheda Manutenzione',
                children: (
                  <Row gutter={[24, 16]}>
                    <Col span={24} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="tab-main-title">Scheda Manutenzione</div>
                      <Button
                        className="btn-add-orange"
                        onClick={() => setContractsDrawerVisible(true)}
                      >
                        Storico Contratti
                      </Button>
                    </Col>
                    <Col span={8}><Form.Item name={['contratto', 'tipologia']} label="Tipologia Contratto"><Input /></Form.Item></Col>
                    <Col span={8}><Form.Item name={['contratto', 'dataStipula']} label="Data Stipula"><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /></Form.Item></Col>
                    <Col span={8}><Form.Item name={['contratto', 'dataScadenza']} label="Data Scadenza"><DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /></Form.Item></Col>

                    <Col span={8}><Form.Item name={['contratto', 'numeroInterventiTotali']} label="Nr. Interventi Totali"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
                    <Col span={8}><Form.Item name={['contratto', 'numeroInterventiFatti']} label="Nr. Interventi Fatti"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
                    <Col span={8}><Form.Item name={['contratto', 'numeroInterventiDaFare']} label="Nr. Interventi Da Fare"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>

                    {/* Sezione Kit in uso */}
                    <Col span={24} style={{ marginTop: 8, marginBottom: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, fontSize: 14, color: '#262626' }}>
                          Kit attualmente in uso:
                        </span>
                        {(() => {
                          const meContratti = strumento?.contratti || [];
                          const contrattoInEssere = meContratti.length > 0
                            ? [...meContratti].sort((a, b) => b.dataStipula.localeCompare(a.dataStipula))[0]
                            : null;
                          const activeKits = contrattoInEssere?.kits || [];

                          if (activeKits.length === 0) {
                            return (
                              <span style={{ color: '#8c8c8c', fontStyle: 'italic', fontSize: 13 }}>
                                Nessun kit associato al contratto in essere
                              </span>
                            );
                          }

                          return (
                            <Space size="small">
                              {activeKits.map((k, idx) => (
                                <Tag key={k.codice || idx} color="blue" style={{ fontWeight: 600, fontSize: 13, padding: '2px 8px' }}>
                                  {k.codice}{k.descrizione ? ` - ${k.descrizione}` : ''}
                                </Tag>
                              ))}
                              <Tooltip title={isKitOpen ? "Nascondi elenco articoli del kit" : "Apri elenco articoli del kit"}>
                                <Button
                                  type="primary"
                                  shape="circle"
                                  size="small"
                                  icon={isKitOpen ? <MinusOutlined /> : <PlusOutlined />}
                                  onClick={() => setIsKitOpen(!isKitOpen)}
                                  style={{ backgroundColor: '#1890ff', borderColor: '#1890ff' }}
                                />
                              </Tooltip>
                            </Space>
                          );
                        })()}
                      </div>

                      {(() => {
                        const meContratti = strumento?.contratti || [];
                        const contrattoInEssere = meContratti.length > 0
                          ? [...meContratti].sort((a, b) => b.dataStipula.localeCompare(a.dataStipula))[0]
                          : null;
                        const activeKits = contrattoInEssere?.kits || [];

                        if (!isKitOpen || activeKits.length === 0) return null;

                        return (
                          <div style={{ marginTop: 12, padding: '16px', backgroundColor: '#fafafa', borderRadius: 8, border: '1px solid #f0f0f0' }}>
                            <div style={{ fontWeight: 600, marginBottom: 12, fontSize: 13, color: '#262626' }}>
                              Elenco Articoli dei Kit in Uso (Contratto in essere):
                            </div>
                            {activeKits.map((kit, kitIdx) => (
                              <Card
                                key={kit.codice || kitIdx}
                                size="small"
                                style={{
                                  marginBottom: kitIdx < activeKits.length - 1 ? 12 : 0,
                                  borderRadius: 6,
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                                  border: '1px solid #e8e8e8'
                                }}
                                title={
                                  <Space>
                                    <Tag color="blue" style={{ fontWeight: 'bold' }}>KIT: {kit.codice}</Tag>
                                    {kit.descrizione && <span style={{ color: '#595959', fontSize: 13 }}>{kit.descrizione}</span>}
                                  </Space>
                                }
                              >
                                <Table
                                  dataSource={kit.articoli || []}
                                  columns={[
                                    { title: 'Codice Articolo', dataIndex: 'codice', key: 'codice', width: '30%' },
                                    { title: 'Descrizione', dataIndex: 'descrizione', key: 'descrizione', width: '50%' },
                                    { title: 'Quantità', dataIndex: 'quantita', key: 'quantita', width: '20%', align: 'right' as const },
                                  ]}
                                  rowKey="codice"
                                  pagination={false}
                                  size="small"
                                  bordered
                                />
                              </Card>
                            ))}
                          </div>
                        );
                      })()}
                    </Col>

                    {/* Sezione Documenti dello Strumento */}
                    {renderDocumentiSection("Documenti dello strumento")}

                    <Col span={24}>
                      <div className="detail-section-title" style={{ marginTop: 16 }}>Interventi di Manutenzione</div>
                      <Table
                        dataSource={(strumento.interventi || []).filter(
                          i => i.tipologia === 'manutenzione'
                        )}
                        columns={interventiManutenzioneColumns}
                        rowKey="codRapportino"
                        size="small"
                      />
                    </Col>
                  </Row>
                )
              }
            ]}
          />
        </ConfigProvider>
        <Drawer
          title={editingIndex !== null ? "Modifica Software/Firmware" : "Aggiungi Software/Firmware"}
          width={400}
          onClose={() => setDrawerVisible(false)}
          open={drawerVisible}
          extra={
            <Space>
              <Button onClick={() => setDrawerVisible(false)}>Annulla</Button>
              <Button onClick={onDrawerSave} type="primary">
                Salva
              </Button>
            </Space>
          }
        >
          <Form form={drawerForm} layout="vertical">
            <Form.Item
              name="tipo"
              label="Tipologia"
              rules={[{ required: true, message: 'Seleziona la tipologia' }]}
            >
              <Select placeholder="Seleziona tipo">
                <Select.Option value="software">Software</Select.Option>
                <Select.Option value="firmware">Firmware</Select.Option>
              </Select>
            </Form.Item>

            <Form.Item
              name="nome"
              label="Nome"
              rules={[{ required: true, message: 'Inserisci il nome' }]}
            >
              <Input placeholder="Es. Firmware Base" />
            </Form.Item>

            <Form.Item
              name="installato"
              label="Versione Installata"
              rules={[{ required: true, message: 'Inserisci la versione installata' }]}
            >
              <Input placeholder="Es. 1.0.0" />
            </Form.Item>

            <Form.Item
              name="aggiornato"
              label="Versione Aggiornata"
              rules={[{ required: true, message: 'Inserisci la versione aggiornata' }]}
            >
              <Input placeholder="Es. 1.1.0" />
            </Form.Item>

            <Form.Item
              name="dataInstallazione"
              label="Data Installazione"
              rules={[{ required: true, message: 'Seleziona la data di installazione' }]}
            >
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Seleziona data" />
            </Form.Item>

            <Form.Item
              name="dataAggiornamento"
              label="Data Aggiornamento"
            >
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Seleziona data" />
            </Form.Item>

            <Form.Item
              name="descrizioneAggiornamento"
              label="Descrizione Aggiornamento"
            >
              <Input.TextArea rows={2} placeholder="Es. Bugfix minori o nuove feature" />
            </Form.Item>

            <Form.Item
              name="note"
              label="Note"
            >
              <Input.TextArea rows={2} placeholder="Note aggiuntive" />
            </Form.Item>
          </Form>
        </Drawer>
        <Drawer
          title="Storico Contratti"
          width={750}
          onClose={() => setContractsDrawerVisible(false)}
          open={contractsDrawerVisible}
        >
          <Table
            dataSource={[...(strumento.contratti || [])].sort((a, b) => b.dataStipula.localeCompare(a.dataStipula))}
            columns={contrattoHistoryColumns}
            rowKey={(record, idx) => record.dataStipula + '-' + idx}
            pagination={false}
            size="small"
            expandable={{
              rowExpandable: (record) => !!record.kits && record.kits.length > 0,
              expandedRowRender: (contratto) => {
                const kits = contratto.kits;
                if (!kits || kits.length === 0) return null;
                return (
                  <div style={{ padding: '8px 16px', backgroundColor: '#fafafa', borderRadius: 4 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 13, color: '#262626' }}>
                      Kit Associati al Contratto:
                    </div>
                    {kits.map((kit, kitIdx) => (
                      <Card
                        key={kitIdx}
                        size="small"
                        style={{
                          marginBottom: kitIdx < kits.length - 1 ? 12 : 0,
                          borderRadius: 6,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                          border: '1px solid #f0f0f0'
                        }}
                        title={
                          <Space>
                            <Tag color="blue" style={{ fontWeight: 'bold' }}>KIT: {kit.codice}</Tag>
                            {kit.descrizione && <span style={{ color: '#595959', fontSize: 13 }}>{kit.descrizione}</span>}
                          </Space>
                        }
                      >
                        <Table
                          dataSource={kit.articoli}
                          columns={[
                            { title: 'Codice Articolo', dataIndex: 'codice', key: 'codice', width: '30%' },
                            { title: 'Descrizione', dataIndex: 'descrizione', key: 'descrizione', width: '50%' },
                            { title: 'Quantità', dataIndex: 'quantita', key: 'quantita', width: '20%', align: 'right' as const },
                          ]}
                          rowKey="codice"
                          pagination={false}
                          size="small"
                          bordered
                        />
                      </Card>
                    ))}
                  </div>
                );
              }
            }}
          />
        </Drawer>
        <Drawer
          title={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileTextOutlined style={{ color: '#1890ff' }} />
              <span>Anteprima Documento: {previewDoc?.nome}</span>
            </div>
          }
          width={650}
          onClose={() => setPreviewVisible(false)}
          open={previewVisible}
          destroyOnClose
          styles={{ body: { padding: '20px', backgroundColor: '#fafafa' } }}
        >
          {previewLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              <Spin size="large" tip="Caricamento anteprima..." />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px solid #f0f0f0' }}>
                <span style={{ fontSize: '12px', color: '#8c8c8c' }}>
                  Tipo: <strong style={{ textTransform: 'capitalize' }}>{previewDoc?.tipo?.replace('_', ' ')}</strong>
                </span>
                <span style={{ fontSize: '12px', color: '#8c8c8c' }}>
                  Formato: <strong>Testo (.txt)</strong>
                </span>
              </div>
              <div
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  border: '1px solid #d9d9d9',
                  borderRadius: '6px',
                  padding: '16px',
                  fontFamily: 'SFMono-Regular, Consolas, "Liberation Mono", Menlo, Courier, monospace',
                  fontSize: '14px',
                  lineHeight: '1.6',
                  color: '#262626',
                  whiteSpace: 'pre-wrap',
                  overflowY: 'auto',
                  boxShadow: 'inset 0 1px 4px rgba(0, 0, 0, 0.05)',
                }}
              >
                {previewContent}
              </div>
            </div>
          )}
        </Drawer>
        <Drawer
          title={editingConfigId ? "Modifica Configurazione" : "Aggiungi Configurazione"}
          width={480}
          onClose={() => setConfigDrawerVisible(false)}
          open={configDrawerVisible}
          destroyOnClose
          extra={
            <Space>
              <Button onClick={() => setConfigDrawerVisible(false)}>Annulla</Button>
              <Button onClick={onConfigDrawerSave} type="primary">
                Salva
              </Button>
            </Space>
          }
        >
          <Form form={configForm} layout="vertical">
            <Form.Item
              name="data"
              label="Data Configurazione"
              rules={[{ required: true, message: 'Seleziona la data' }]}
            >
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Seleziona data" />
            </Form.Item>

            <Form.Item
              name="riepilogo"
              label="Riepilogo"
              rules={[{ required: true, message: 'Inserisci il riepilogo' }]}
            >
              <Input.TextArea rows={6} placeholder="Riepilogo della configurazione..." />
            </Form.Item>

            <Form.Item label="File Allegati">
              <ul style={{ padding: 0, listStyle: 'none', marginBottom: '12px' }}>
                {(configFiles || []).map((file, idx) => (
                  <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', padding: '6px 12px', background: '#f5f5f5', borderRadius: '4px', border: '1px solid #e8e8e8' }}>
                    <span style={{ fontSize: '13px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '300px' }}>
                      {file}
                    </span>
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleDeleteConfigFile(file)}
                      size="small"
                    />
                  </li>
                ))}
              </ul>
              <Upload
                beforeUpload={(file) => {
                  handleUploadFile(file);
                  return false;
                }}
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />} loading={uploadingFile} style={{ width: '100%' }}>
                  Seleziona file da caricare
                </Button>
              </Upload>
            </Form.Item>
          </Form>
        </Drawer>
      </Form>
    </div>
  );
};

export default StrumentoDetail;
