import Select from 'react-select';

const styles = {
  container: (base) => ({
    ...base,
    width: '100%',
    minWidth: 0,
    fontSize: 14,
  }),
  control: (base, state) => ({
    ...base,
    minHeight: 52,
    borderRadius: 12,
    backgroundColor: '#1E1E2A',
    borderColor: state.isFocused ? '#EBC73D' : 'rgba(235,199,61,.18)',
    boxShadow: state.isFocused
      ? '0 0 0 3px rgba(235,199,61,.12)'
      : 'none',
    opacity: state.isDisabled ? 0.6 : 1,
    '&:hover': { borderColor: '#EBC73D' },
  }),
  valueContainer: (base) => ({
    ...base,
    padding: '8px 12px',
  }),
  singleValue: (base) => ({
    ...base,
    color: '#fff',
    whiteSpace: 'normal',
  }),
  placeholder: (base) => ({
    ...base,
    color: 'rgba(255,255,255,.4)',
  }),
  input: (base) => ({
    ...base,
    color: '#fff',
    margin: 0,
    padding: 0,
    '& input': {
      background: 'transparent !important',
      border: '0 !important',
      borderRadius: '0 !important',
      boxShadow: 'none !important',
      padding: '0 !important',
      outline: 'none !important',
      fontSize: '16px !important',
      color: '#fff !important',
    },
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 100,
  }),
  menu: (base) => ({
    ...base,
    backgroundColor: '#161620',
    border: '1px solid rgba(235,199,61,.2)',
    borderRadius: 14,
    overflow: 'hidden',
    boxShadow: '0 16px 40px rgba(0,0,0,.45)',
  }),
  menuList: (base) => ({
    ...base,
    padding: 6,
    overscrollBehavior: 'contain',
    scrollbarWidth: 'thin',
    scrollbarColor: '#B8952E #161620',
  }),
  option: (base, state) => ({
    ...base,
    minHeight: 48,
    padding: '10px 12px',
    borderRadius: 8,
    cursor: 'pointer',
    whiteSpace: 'normal',
    overflowWrap: 'anywhere',
    backgroundColor: state.isSelected
      ? '#EBC73D'
      : state.isFocused
        ? 'rgba(235,199,61,.1)'
        : 'transparent',
    color: state.isSelected ? '#0A0A0F' : '#fff',
    ':active': { backgroundColor: 'rgba(235,199,61,.25)' },
  }),
  dropdownIndicator: (base) => ({
    ...base,
    color: '#EBC73D',
  }),
};

export default function AtletSelect({
  id,
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  hint,
}) {
  return (
    <div className="min-w-0 w-full">
      <label
        htmlFor={id}
        className="block text-xs font-bold text-white/70 mb-1.5"
      >
        {label}
      </label>

      <Select
        inputId={id}
        instanceId={id}
        classNamePrefix="atlet-select"
        options={options}
        value={
          options.find((item) => String(item.value) === String(value)) || null
        }
        onChange={(item) => onChange(item?.value ?? '')}
        getOptionValue={(item) => String(item.value)}
        getOptionLabel={(item) =>
          [item.label, item.description].filter(Boolean).join(' ')
        }
        formatOptionLabel={(item, { context }) => (
          <div>
            <span className="font-semibold">{item.label}</span>
            {context === 'menu' && item.description && (
              <span className="block text-xs mt-0.5 opacity-70">
                {item.description}
              </span>
            )}
          </div>
        )}
        placeholder={placeholder}
        isDisabled={disabled}
        isSearchable
        components={{ IndicatorSeparator: null }}
        menuPortalTarget={
          typeof document !== 'undefined' ? document.body : null
        }
        menuPosition="fixed"
        menuPlacement="auto"
        maxMenuHeight={240}
        menuShouldScrollIntoView={false}
        closeMenuOnScroll={(event) =>
          !event.target?.closest?.('.atlet-select__menu')
        }
        noOptionsMessage={() => 'Pilihan tidak ditemukan'}
        aria-describedby={hint ? `${id}-hint` : undefined}
        styles={styles}
      />

      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-xs text-white/40">
          {hint}
        </p>
      )}
    </div>
  );
}