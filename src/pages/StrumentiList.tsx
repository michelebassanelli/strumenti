import { useEffect } from 'react';
import { Form, Input, Select, Button, Table, DatePicker, Tooltip } from 'antd';
import { SearchOutlined, EyeOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { getStrumenti } from '../api/strumenti';
import type { StrumentoFiltri, ElencoStrumenti } from '../types';

const { RangePicker } = DatePicker;

interface Props {
  onNavigate: (view: 'list' | 'detail' | 'back', codice?: string) => void;
  activeFilters: StrumentoFiltri | null;
  setActiveFilters: (filters: StrumentoFiltri | null) => void;
}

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
}

const StrumentiList = ({ onNavigate, activeFilters, setActiveFilters }: Props) => {
  const [form] = Form.useForm();

  const { data: strumenti, isFetching } = useQuery({
    queryKey: ['strumenti', activeFilters],
    queryFn: () => getStrumenti(activeFilters!),
    enabled: !!activeFilters, // Fetch only when filters are applied (after clicking Cerca)
  });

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
    };
    setActiveFilters(filters);
  };

  const columns = [
    {
      title: 'Action',
      key: 'azioni',
      width: 70,
      align: 'center' as const,
      render: (_: unknown, record: ElencoStrumenti) => (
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
      render: (text: string, record: ElencoStrumenti) => (
        <Tooltip title={record.codice ? `Codice Strumento: ${record.codice}` : undefined}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <strong>{text || '-'}</strong>
            {record.codice && (
              <InfoCircleOutlined style={{ color: '#1677ff', fontSize: '13px' }} />
            )}
          </span>
        </Tooltip>
      )
    },
    {
      title: 'Modello',
      dataIndex: 'modello',
      key: 'modello',
    },
    {
      title: 'Famiglia',
      dataIndex: 'famiglia',
      key: 'famiglia',
    },
    {
      title: 'Descrizione',
      dataIndex: 'descrizione',
      key: 'descrizione',
    },
    {
      title: 'Cliente',
      dataIndex: 'cliente',
      key: 'cliente',
    },
    {
      title: 'Destinazione',
      dataIndex: 'destinazione',
      key: 'destinazione',
    },
    {
      title: 'Regione',
      dataIndex: 'regione',
      key: 'regione',
    },
    {
      title: 'Fornitore',
      dataIndex: 'fornitore',
      key: 'fornitore',
    },
    {
      title: 'Data',
      align: 'center' as const,
      children: [
        {
          title: 'Installazione',
          dataIndex: 'dataInstallazione',
          key: 'dataInstallazione',
          align: 'center' as const,
          render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
        },
        {
          title: 'Assistenza',
          dataIndex: 'dataAssistenza',
          key: 'dataAssistenza',
          align: 'center' as const,
          render: (text: string) => text ? dayjs(text).format('DD/MM/YYYY') : '-'
        },
        {
          title: 'Manutenzione',
          dataIndex: 'dataManutenzione',
          key: 'dataManutenzione',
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

      <Form form={form} layout="vertical" onFinish={onFinish}>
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
            <Form.Item name="codiceStrumento" label="Codice Strumento">
              <Input placeholder="Es. STR-0001" allowClear />
            </Form.Item>
            <Form.Item name="modello" label="Modello Strumento">
              <Input placeholder="Es. Modello-X1" allowClear />
            </Form.Item>
            <Form.Item name="descrizione" label="Descrizione">
              <Input placeholder="Inserisci descrizione" allowClear />
            </Form.Item>
            <Form.Item name="famiglia" label="Famiglia">
              <Input placeholder="Es. Chimica" allowClear />
            </Form.Item>
            <Form.Item name="codiceProgetto" label="Codice Progetto">
              <Input placeholder="Es. PRJ-001" allowClear />
            </Form.Item>
            <Form.Item name="matricolaInterna" label="Matricola Interna">
              <Input placeholder="Es. MAT-001" allowClear />
            </Form.Item>
            <Form.Item name="matricolaFornitore" label="Matricola Fornitore">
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
          <Table 
            columns={columns} 
            dataSource={strumenti} 
            rowKey="codice" 
            loading={isFetching}
            pagination={{ pageSize: 10 }}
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
