export const deleteByPath = (obj, path) => {
    const keys = path.split(".");
    
    let current = obj;
  
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current) return; // safety check
      current = current[keys[i]];
    }
  
    delete current?.[keys[keys.length - 1]];
  }