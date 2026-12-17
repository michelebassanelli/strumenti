import { useEffect, useMemo, useState } from 'react';
import { Form, Input, Select, Button, Table, DatePicker, Tooltip, Flex, Typography, Tag } from 'antd';
import {
  SearchOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  DeploymentUnitOutlined,
  NodeIndexOutlined,
  DownOutlined,
  UpOutlined,
  RightOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getStrumenti } from '../api/strumenti';
import type { StrumentoFiltri, ElencoStrumenti } from '../types';
import { loadRuntimeConfig, DEFAULT_TRASFERISCI_URL } from '../config';

const { RangePicker } = DatePicker;

interface Props {
  onNavigate: (view: 'list' | 'detail' | 'back', codice?: string) => void;
  activeFilters: StrumentoFiltri | null;
  setActiveFilters: (filters: StrumentoFiltri | null) => void;
}

export type TreeRowRecord = ElencoStrumenti & {
  tipologia: 'Strumento' | 'Accessorio';
  children?: TreeRowRecord[];
};

interface FormValues {
  cliente?: string;
  destinazione?: string;
  regione?: string;
  dateInstallazione?: [dayjs.Dayjs, dayjs.Dayjs] | null;
  dateAssistenza?: [dayjs.Dayjs, dayjs.Dayjs] | null;
  dateManutenzione?: [dayjs.Dayjs, dayjs.Dayjs] | null;
  codiceStrumento?: string;
  modello?: string;
  descrizione?: string;
  famiglia?: string;
  codiceProgetto?: string;
  isAccessorio?: 'true' | 'false' | null;
  matricolaInterna?: string;
  matricolaFornitore?: string;
  venditaTerzi?: 'true' | 'false' | null;
  fornitoreOriginario?: string;
  dismesso?: 'true' | 'false' | null;
}

const StrumentiList = ({ onNavigate, activeFilters, setActiveFilters }: Props) => {
  const [form] = Form.useForm();

  const { data: strumenti, isFetching } = useQuery({
    queryKey: ['strumenti', activeFilters],
    queryFn: () => getStrumenti(activeFilters!),
    enabled: !!activeFilters, // Fetch only when filters are applied (after clicking Cerca)
  });

  const [trasferisciUrl, setTrasferisciUrl] = useState<string>(DEFAULT_TRASFERISCI_URL);
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(() => Boolean(
    (activeFilters?.venditaTerzi !== undefined && activeFilters?.venditaTerzi !== null) ||
    activeFilters?.fornitoreOriginario ||
    activeFilters?.modello ||
    activeFilters?.descrizione ||
    activeFilters?.famiglia ||
    activeFilters?.codiceProgetto ||
    activeFilters?.matricolaInterna ||
    activeFilters?.matricolaFornitore
  ));

  useEffect(() => {
    loadRuntimeConfig().then((cfg) => {
      const url = cfg.trasferisciUrl || cfg.urlTrasferisci;
      if (url && typeof url === 'string') {
        setTrasferisciUrl(url);
      }
    });
  }, []);

  const handleTrasferisci = () => {
    const url = trasferisciUrl || DEFAULT_TRASFERISCI_URL;
    window.open(url, '_blank');
  };

  // Re-popola il form all'avvio se ci sono già filtri attivi
  useEffect(() => {
    if (activeFilters) {
      form.setFieldsValue({
        cliente: activeFilters.cliente,
        destinazione: activeFilters.destinazione,
        regione: activeFilters.regione,
        dateInstallazione: activeFilters.dataInstallazioneDa && activeFilters.dataInstallazioneA
          ? [dayjs(activeFilters.dataInstallazioneDa), dayjs(activeFilters.dataInstallazioneA)]
          : null,
        dateAssistenza: activeFilters.dataAssistenzaDa && activeFilters.dataAssistenzaA
          ? [dayjs(activeFilters.dataAssistenzaDa), dayjs(activeFilters.dataAssistenzaA)]
          : null,
        dateManutenzione: activeFilters.dataManutenzioneDa && activeFilters.dataManutenzioneA
          ? [dayjs(activeFilters.dataManutenzioneDa), dayjs(activeFilters.dataManutenzioneA)]
          : null,
        codiceStrumento: activeFilters.codiceStrumento,
        modello: activeFilters.modello,
        descrizione: activeFilters.descrizione,
        famiglia: activeFilters.famiglia,
        codiceProgetto: activeFilters.codiceProgetto,
        isAccessorio: activeFilters.isAccessorio === true
          ? 'true'
          : activeFilters.isAccessorio === false
            ? 'false'
            : undefined,
        matricolaInterna: activeFilters.matricolaInterna,
        matricolaFornitore: activeFilters.matricolaFornitore,
        venditaTerzi: activeFilters.venditaTerzi === true
          ? 'true'
          : activeFilters.venditaTerzi === false
            ? 'false'
            : undefined,
        fornitoreOriginario: activeFilters.fornitoreOriginario,
        dismesso: activeFilters.dismesso === true
          ? 'true'
          : activeFilters.dismesso === false
            ? 'false'
            : undefined,
      });
    } else {
      form.setFieldsValue({
        dismesso: 'false',
      });
    }
  }, [activeFilters, form]);

  const onFinish = (values: FormValues) => {
    const filters: StrumentoFiltri = {
      cliente: values.cliente || '',
      destinazione: values.destinazione || '',
      regione: values.regione || '',
      dataInstallazioneDa: values.dateInstallazione ? values.dateInstallazione[0].format('YYYY-MM-DD') : null,
      dataInstallazioneA: values.dateInstallazione ? values.dateInstallazione[1].format('YYYY-MM-DD') : null,
      dataAssistenzaDa: values.dateAssistenza ? values.dateAssistenza[0].format('YYYY-MM-DD') : null,
      dataAssistenzaA: values.dateAssistenza ? values.dateAssistenza[1].format('YYYY-MM-DD') : null,
      dataManutenzioneDa: values.dateManutenzione ? values.dateManutenzione[0].format('YYYY-MM-DD') : null,
      dataManutenzioneA: values.dateManutenzione ? values.dateManutenzione[1].format('YYYY-MM-DD') : null,
      codiceStrumento: values.codiceStrumento || '',
      modello: values.modello || '',
      descrizione: values.descrizione || '',
      famiglia: values.famiglia || '',
      codiceProgetto: values.codiceProgetto || '',
      isAccessorio: values.isAccessorio === 'true' ? true : values.isAccessorio === 'false' ? false : null,
      matricolaInterna: values.matricolaInterna || '',
      matricolaFornitore: values.matricolaFornitore || '',
      venditaTerzi: values.venditaTerzi === 'true' ? true : values.venditaTerzi === 'false' ? false : null,
      fornitoreOriginario: values.fornitoreOriginario || '',
      dismesso: values.dismesso === 'true' ? true : values.dismesso === 'false' ? false : null,
    };
    setActiveFilters(filters);
  };

  // Costruzione della struttura ad albero:
  // - Strumenti a livello radice
  // - Accessori annidati come children sotto lo strumento su cui sono installati
  // - Accessori senza genitore nell'elenco mantenuti al livello radice
  const treeData = useMemo(() => {
    if (!strumenti || strumenti.length === 0) return [];

    const processedList: TreeRowRecord[] = strumenti.map((item) => {
      const isAcc = Boolean(
        item.isAccessorio === true ||
        (item.installatoSuStrumento && String(item.installatoSuStrumento).trim() !== '' && String(item.installatoSuStrumento).trim() !== '0') ||
        (typeof item.tipologia === 'string' && item.tipologia.toLowerCase() === 'accessorio')
      );
      return {
        ...item,
        codice: String(item.codice),
        tipologia: isAcc ? 'Accessorio' : 'Strumento',
      };
    });

    const tree: TreeRowRecord[] = [];
    const lookup: Record<string, TreeRowRecord> = {};

    // 1° passaggio: mappa lookup e strumenti radice
    processedList.forEach((item) => {
      if (item.codice) {
        lookup[String(item.codice).trim()] = item;
      }
      if (item.tipologia === 'Strumento') {
        tree.push({ ...item, children: [] });
      }
    });

    // 2° passaggio: posiziona accessori dentro children del genitore
    processedList.forEach((item) => {
      if (item.tipologia === 'Accessorio') {
        const parentRef = item.installatoSuStrumento ? String(item.installatoSuStrumento).trim() : '';
        const parent = parentRef ? lookup[parentRef] : null;

        if (parent && parent.tipologia === 'Strumento') {
          const treeParent = tree.find(t => String(t.codice).trim() === String(parent.codice).trim());
          if (treeParent) {
            if (!treeParent.children) treeParent.children = [];
            treeParent.children.push({ ...item });
          } else {
            tree.push({ ...item });
          }
        } else {
          tree.push({ ...item });
        }
      }
    });

    // Pulisce l'array children vuoto per non mostrare l'icona di espansione inutile
    tree.forEach((node) => {
      if (node.children && node.children.length === 0) {
        delete node.children;
      }
    });

    return tree;
  }, [strumenti]);

  const columns: ColumnsType<TreeRowRecord> = [
    {
      title: 'Action',
      key: 'azioni',
      width: 70,
      fixed: 'left',
      align: 'center' as const,
      render: (_: unknown, record: TreeRowRecord) => (
        <Button
          className="btn-action-view"
          icon={<EyeOutlined />}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate('detail', record.codice);
          }}
        />
      ),
    },
    {
      title: 'Codice Articolo',
      dataIndex: 'codArticolo',
      key: 'codArticolo',
      width: 230,
      render: (text: string, record: TreeRowRecord) => (
        <Tooltip title={record.codice ? `Codice: ${record.codice}` : undefined} placement="topLeft">
          <Flex
            align="center"
            wrap="nowrap"
            gap={6}
            style={{ cursor: record.codice ? 'pointer' : 'default', whiteSpace: 'nowrap' }}
          >
            {record.tipologia === 'Strumento' ? (
              <DeploymentUnitOutlined style={{ color: '#1890ff', fontSize: '16px', flexShrink: 0 }} />
            ) : (
              <NodeIndexOutlined style={{ color: '#faad14', fontSize: '14px', flexShrink: 0 }} />
            )}
            <Typography.Text
              strong={record.tipologia === 'Strumento'}
              style={{
                fontSize: record.tipologia === 'Accessorio' ? '0.9em' : '1em',
                color: record.tipologia === 'Strumento' ? '#262626' : '#595959',
                whiteSpace: 'nowrap',
              }}
            >
              {text ? text.trim() : '-'}
            </Typography.Text>
            {record.codice && (
              <InfoCircleOutlined style={{ color: '#1890ff', fontSize: '13px', flexShrink: 0 }} />
            )}
          </Flex>
        </Tooltip>
      )
    },
    {
      title: 'Tipologia',
      dataIndex: 'tipologia',
      key: 'tipologia',
      width: 110,
      align: 'center' as const,
      render: (_: string, record: TreeRowRecord) => (
        <Tag color={record.tipologia === 'Strumento' ? 'blue' : 'orange'}>
          {record.tipologia}
        </Tag>
      ),
    },
    {
      title: 'Dismesso',
      dataIndex: 'dismesso',
      key: 'dismesso',
      width: 100,
      align: 'center' as const,
      render: (val: boolean | null | undefined) => (
        val ? <Tag color="error">Sì</Tag> : <Tag color="default">No</Tag>
      ),
    },
    {
      title: 'Modello',
      dataIndex: 'modello',
      key: 'modello',
      width: 150,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'Famiglia',
      dataIndex: 'famiglia',
      key: 'famiglia',
      width: 130,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'Descrizione',
      dataIndex: 'descrizione',
      key: 'descrizione',
      width: 300,
      ellipsis: {
        showTitle: false,
      },
      render: (text: string) => (
        <Tooltip placement="topLeft" title={text}>
          <span style={{ display: 'block', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {text || '-'}
          </span>
        </Tooltip>
      ),
    },
    {
      title: 'Cliente',
      dataIndex: 'cliente',
      key: 'cliente',
      width: 180,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'Destinazione',
      dataIndex: 'destinazione',
      key: 'destinazione',
      width: 200,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'Contratto Manutenzione',
      align: 'center' as const,
      children: [
        {
          title: 'Numero',
          dataIndex: 'numeroContrattoManutenzione',
          key: 'numeroContrattoManutenzione',
          width: 150,
          ellipsis: true,
          render: (text: string | null | undefined) => text || '-',
        },
        {
          title: 'Durata',
          dataIndex: 'durataContrattoManutenzione',
          key: 'durataContrattoManutenzione',
          width: 110,
          align: 'center' as const,
          render: (text: string | null | undefined) => text || '-',
        },
        {
          title: 'Scadenza',
          dataIndex: 'scadenzaContrattoManutenzione',
          key: 'scadenzaContrattoManutenzione',
          width: 120,
          align: 'center' as const,
          render: (text: string | null | undefined) => text ? dayjs(text).format('DD/MM/YYYY') : '-',
        },
      ],
    },
    {
      title: 'Fornitore',
      dataIndex: 'fornitore',
      key: 'fornitore',
      width: 160,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'Collegato a',
      dataIndex: 'installatoSuStrumento',
      key: 'installatoSuStrumento',
      width: 110,
      align: 'center' as const,
      render: (val: string, record: TreeRowRecord) =>
        record.tipologia === 'Accessorio' && val ? val : '-',
    },
    {
      title: 'Data',
      align: 'center' as const,
      children: [
        {
          title: 'Installazione',
          dataIndex: 'dataInstallazione',
          key: 'dataInstallazione',
          width: 110,
          align: 'center' as const,
          render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
        },
        {
          title: 'Assistenza',
          dataIndex: 'dataAssistenza',
          key: 'dataAssistenza',
          width: 110,
          align: 'center' as const,
          render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
        },
        {
          title: 'Manutenzione',
          dataIndex: 'dataManutenzione',
          key: 'dataManutenzione',
          width: 110,
          align: 'center' as const,
          render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
        },
      ]
    },
  ];

  return (
    <div className="premium-card">
      <div className="page-header">
        <h2 className="page-title">Ricerca Strumenti</h2>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ dismesso: 'false' }}>
        <div className="filters-container">

          {/* Cliente Group */}
          <div className="filter-group">
            <div className="filter-group-title">Cliente</div>
            <Form.Item name="cliente" label="Cliente (Codice o Ragione Sociale)">
              <Input placeholder="Es. C001 o Acme Corp" allowClear />
            </Form.Item>
            <Form.Item name="destinazione" label="Destinazione">
              <Input placeholder="Es. Laboratorio 1" allowClear />
            </Form.Item>
            <Form.Item name="regione" label="Regione">
              <Input placeholder="Es. Lombardia" allowClear />
            </Form.Item>
            <Form.Item name="venditaTerzi" label="Vendita di Terzi" hidden={!showMoreFilters}>
              <Select allowClear placeholder="Tutti">
                <Select.Option value="true">Sì</Select.Option>
                <Select.Option value="false">No</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="fornitoreOriginario" label="Fornitore Originario" hidden={!showMoreFilters}>
              <Input placeholder="Es. Fornitore ABC" allowClear />
            </Form.Item>
          </div>

          {/* Strumento Group */}
          <div className="filter-group">
            <div className="filter-group-title">Strumenti/Accessorio</div>
            <Form.Item name="isAccessorio" label="Tipologia">
              <Select allowClear placeholder="Seleziona tipologia">
                <Select.Option value="false">Strumento</Select.Option>
                <Select.Option value="true">Accessorio</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="dismesso" label="Dismesso">
              <Select allowClear placeholder="Tutti">
                <Select.Option value="true">Sì</Select.Option>
                <Select.Option value="false">No</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item name="codiceStrumento" label="Codice Strumento">
              <Input placeholder="Es. STR-0001" allowClear />
            </Form.Item>
            <Form.Item name="modello" label="Modello Strumento" hidden={!showMoreFilters}>
              <Input placeholder="Es. Modello-X1" allowClear />
            </Form.Item>
            <Form.Item name="descrizione" label="Descrizione" hidden={!showMoreFilters}>
              <Input placeholder="Inserisci descrizione" allowClear />
            </Form.Item>
            <Form.Item name="famiglia" label="Famiglia" hidden={!showMoreFilters}>
              <Input placeholder="Es. Chimica" allowClear />
            </Form.Item>
            <Form.Item name="codiceProgetto" label="Codice Progetto" hidden={!showMoreFilters}>
              <Input placeholder="Es. PRJ-001" allowClear />
            </Form.Item>
            <Form.Item name="matricolaInterna" label="Matricola Interna" hidden={!showMoreFilters}>
              <Input placeholder="Es. MAT-001" allowClear />
            </Form.Item>
            <Form.Item name="matricolaFornitore" label="Matricola Fornitore" hidden={!showMoreFilters}>
              <Input placeholder="Es. FRN-SN-001" allowClear />
            </Form.Item>
          </div>

          {/* Interventi Group */}
          <div className="filter-group">
            <div className="filter-group-title">Date Interventi</div>
            <Form.Item name="dateInstallazione" label="Data Installazione (Da - A)">
              <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="dateAssistenza" label="Data Assistenza (Da - A)">
              <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="dateManutenzione" label="Data Manutenzione (Da - A)">
              <RangePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
            </Form.Item>
          </div>

        </div>

        <div className="action-buttons">
          <Button
            onClick={() => setShowMoreFilters((prev) => !prev)}
            icon={showMoreFilters ? <UpOutlined /> : <DownOutlined />}
            style={{ marginRight: 'auto' }}
          >
            {showMoreFilters ? 'Meno filtri' : 'Altri filtri'}
          </Button>
          <Button onClick={handleTrasferisci}>
            Trasferisci Parco Macchine
          </Button>
          <Button onClick={() => {
            form.resetFields();
            setActiveFilters(null);
          }}>
            Resetta Filtri
          </Button>
          <Button className="btn-cerca-orange" htmlType="submit" icon={<SearchOutlined />} loading={isFetching}>
            Cerca
          </Button>
        </div>
      </Form>

      {activeFilters && (
        <div style={{ marginTop: 32 }}>
          <Table<TreeRowRecord>
            columns={columns}
            dataSource={treeData}
            rowKey="codice"
            loading={isFetching}
            scroll={{ x: 2300 }}
            rowClassName={(record) => {
              if (!record.scadenzaContrattoManutenzione) return '';
              const scadenza = dayjs(record.scadenzaContrattoManutenzione);
              if (!scadenza.isValid()) return '';
              return scadenza.isBefore(dayjs(), 'day')
                ? 'row-contratto-scaduto'
                : 'row-contratto-valido';
            }}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50'],
              showTotal: (total, range) => `${range[0]}-${range[1]} di ${total} elementi`,
            }}
            expandable={{
              defaultExpandAllRows: false,
              expandIconColumnIndex: 1,
              expandIcon: ({ expanded, onExpand, record }) => {
                if (!record.children || record.children.length === 0) return null;
                return expanded ? (
                  <DownOutlined
                    style={{ marginRight: 8, fontSize: '12px', cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onExpand(record, e);
                    }}
                  />
                ) : (
                  <RightOutlined
                    style={{ marginRight: 8, fontSize: '12px', cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onExpand(record, e);
                    }}
                  />
                );
              }
            }}
            onRow={(record) => {
              return {
                onClick: () => {
                  onNavigate('detail', record.codice);
                },
                style: { cursor: 'pointer' }
              };
            }}
          />
        </div>
      )}
    </div>
  );
};

export default StrumentiList;
