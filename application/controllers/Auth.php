<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Auth extends CI_Controller {
    
    public function login() {
        // Javascript'ten gelen JSON verisini yakala
        $json = file_get_contents('php://input');
        $data = json_decode($json, true);
        
        $username = isset($data['username']) ? $data['username'] : '';
        $password = isset($data['password']) ? $data['password'] : '';
        
        $this->load->model('Auth_model');
        $is_valid = $this->Auth_model->check_login($username, $password);
        
        if ($is_valid) {
            // Şifre doğruysa JSON olarak başarı mesajı ve bir "Giriş Anahtarı" (Token) yolla
            echo json_encode(array(
                'status' => 'success', 
                'token' => 'statix_admin_logged_in'
            ));
        } else {
            // Şifre yanlışsa hata fırlat
            echo json_encode(array('status' => 'error'));
        }
    }
}