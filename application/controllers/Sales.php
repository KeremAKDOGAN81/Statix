<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Sales extends CI_Controller {

    public function __construct() {
        parent::__construct();
        // Tarayıcı çakışmalarını önlemek için JSON ayarı
        header('Content-Type: application/json');
    }

    public function save_data() {
        // JS'den gelen ham veriyi oku
        $stream_clean = $this->input->raw_input_stream;
        $json_data = json_decode($stream_clean, true);

        if (!empty($json_data)) {
            $kaydedilen = 0;

            foreach ($json_data as $row) {
                // Excel sütunlarını veritabanı sütunlarıyla eşleştiriyoruz
                $data = array(
                    'urun_adi'     => isset($row['Ürün Adı']) ? $row['Ürün Adı'] : null,
                    'kategori'     => isset($row['Kategori']) ? $row['Kategori'] : null,
                    'toplam_tutar' => isset($row['Toplam Tutar (TL)']) ? floatval($row['Toplam Tutar (TL)']) : 0.00
                );

                if ($this->db->insert('sales_data', $data)) {
                    $kaydedilen++;
                }
            }
            echo json_encode(array('status' => 'success', 'message' => $kaydedilen . ' satır veritabanına başarıyla kaydedildi!'));
        } else {
            echo json_encode(array('status' => 'error', 'message' => 'Veri alınamadı.'));
        }
    }

    public function get_dashboard_stats() {
        $this->load->model('Sales_model');

        $revenue = $this->Sales_model->get_monthly_revenue();
        $critical = $this->Sales_model->get_critical_stock();
        $dead = $this->Sales_model->get_dead_stock();


        echo json_encode(array(
            'monthly_revenue' => $revenue ? $revenue : 0,
            'critical_stock' => $critical,
            'dead_stock' => $dead
            ));
    }
}