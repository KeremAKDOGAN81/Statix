<?php
class Sales_model extends CI_Model {

    public function get_monthly_revenue() {
        $this->db->select('SUM(toplam_tutar) as toplam_ciro');
        $this->db->where('MONTH(eklenme_tarihi)', date('m'));
        $this->db->where('YEAR(eklenme_tarihi)', date('Y'));
        $query = $this->db->get('sales_data');
        return $query->row()->toplam_ciro;
    }

    public function get_critical_stock() {
        $this->db->select('urun_adi, stok_miktari');
        $this->db->where('stok_miktari <=', 10);
        $this->db->order_by('stok_miktari', 'ASC');
        $this->db->limit(5);
        $query = $this->db->get('sales_data');
        return $query -> result_array();
    }

    public function get_dead_stock() {
        $this->db->select('urun_adi, stok_miktari');
        $this->db->order_by('stok_miktari', 'DESC');
        $this->db->limit(5); 
        $query = $this->db->get('sales_data');
        return $query->result_array();
    }

    // Gelen veriyi kaydetmeden önce kontrol et
    public function save_sales_data($data) {
        // 1. Bu ürün, bu fiyatla, BUGÜN eklenmiş mi diye veritabanına sor
        $this->db->where('urun_adi', $data['urun_adi']);
        $this->db->where('toplam_tutar', $data['toplam_tutar']);
        $this->db->where('DATE(eklenme_tarihi)', date('Y-m-d')); // Sadece bugünün kayıtlarına bak
        
        $query = $this->db->get('sales_data');
        
        // 2. Eğer sonuç 0 ise (yani daha önce eklenmemişse) veritabanına kaydet
        if ($query->num_rows() == 0) {
            // Varsayılan stok miktarını da ekleyelim ki boş kalmasın
            $data['stok_miktari'] = 50; 
            $this->db->insert('sales_data', $data);
            return true; // Kayıt başarılı
        }
        
        return false; // Zaten var, kaydetmeyi reddetti
    }
}